const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

// The routers read TEMP_DIR when they are loaded, and the logger writes ./logs.
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'safedocs-test-'));
const TEMP_DIR = path.join(ROOT, 'uploads');
fs.mkdirSync(TEMP_DIR);
process.env.TEMP_DIR = TEMP_DIR;
process.chdir(ROOT);

const express = require('express');
const { PDFDocument } = require('pdf-lib');
const { resolveInTempDir, safeExtension } = require('../dist/security/tempPath');
const { PdfValidator } = require('../dist/security/PdfValidator');

async function serve(t, routerModule) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(require(routerModule).default);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

async function pdfBytes() {
  const doc = await PDFDocument.create();
  doc.addPage();
  return doc.save({ useObjectStreams: false });
}

function form(field, files) {
  const data = new FormData();
  for (const [bytes, name] of files) {
    data.append(field, new Blob([bytes], { type: 'application/pdf' }), name);
  }
  return data;
}

test('resolveInTempDir accepts files inside TEMP_DIR only', () => {
  const inside = path.join(TEMP_DIR, 'a.pdf');
  assert.equal(resolveInTempDir(inside), path.resolve(inside));
  for (const bad of [
    path.join(TEMP_DIR, '..', 'secret.txt'),
    `${TEMP_DIR}-sibling${path.sep}a.pdf`,
    TEMP_DIR,
    '/etc/passwd',
  ]) {
    assert.throws(() => resolveInTempDir(bad), /PATH_OUTSIDE_TEMP_DIR/, bad);
  }
});

test('safeExtension keeps normal extensions and drops the rest', () => {
  for (const ext of ['.pdf', '.docx', '.JPEG', '.png']) {
    assert.equal(safeExtension(`x${ext}`), ext);
  }
  for (const name of ['x', 'a.%2F..%2Fx', 'a.p df', 'a.toolongextension']) {
    assert.equal(safeExtension(name), '', name);
  }
});

test('PdfValidator does not read files outside TEMP_DIR', async () => {
  const outside = path.join(ROOT, 'outside.pdf');
  fs.writeFileSync(outside, '%PDF-1.7\n%%EOF');
  assert.deepEqual(await PdfValidator.validateFile(outside), {
    isValid: false,
    reason: 'VALIDATION_PROCESS_FAILED',
  });
});

test('/merge rejects tampered "files" parameters and still merges real uploads', async (t) => {
  const base = await serve(t, '../dist/routes/pdf');
  const tampered = [
    ['/merge', { body: new URLSearchParams('files=a&files=b') }],
    ['/merge', { headers: { 'content-type': 'application/json' }, body: '{"files":"aaaa"}' }],
    ['/merge?files=aaaa', {}],
  ];
  for (const [url, init] of tampered) {
    const res = await fetch(base + url, { method: 'POST', ...init });
    assert.equal(res.status, 400, url);
  }
  const pdf = await pdfBytes();
  const res = await fetch(`${base}/merge`, {
    method: 'POST',
    body: form('files', [[pdf, 'a.pdf'], [pdf, 'b.pdf']]),
  });
  assert.equal(res.status, 200);
  assert.equal((await PDFDocument.load(await res.arrayBuffer())).getPageCount(), 2);
});

test('upload routes still process files, and traversal filenames stay in TEMP_DIR', async (t) => {
  const base = await serve(t, '../dist/routes/pdfRoutes');
  const created = [];
  const original = fs.createWriteStream;
  fs.createWriteStream = (file, ...args) => {
    created.push(String(file));
    return original(file, ...args);
  };
  t.after(() => {
    fs.createWriteStream = original;
  });

  const res = await fetch(`${base}/rotate`, {
    method: 'POST',
    body: form('file', [[await pdfBytes(), '../../escape.pdf']]),
  });
  assert.equal(res.status, 200);

  await fetch(`${base}/sign`, {
    method: 'POST',
    body: form('signature', [['x', 'a.%2F..%2Fx']]),
  });

  const uploads = created.filter((file) => file.startsWith(TEMP_DIR));
  assert.equal(uploads.length, 2);
  for (const file of uploads) assert.equal(path.dirname(file), TEMP_DIR);
  assert.match(path.basename(uploads[1]), /^[0-9a-f-]{36}$/);
});

test('admin routes that touch the filesystem are rate limited', async (t) => {
  const base = await serve(t, '../dist/routes/adminRoutes');
  for (const route of ['/status', '/audit-log']) {
    let last;
    for (let i = 0; i < 31; i += 1) last = await fetch(base + route);
    assert.equal(last.status, 429, route);
  }
  assert.equal((await fetch(`${base}/health`)).status, 200);
});
