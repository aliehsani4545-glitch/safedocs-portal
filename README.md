# SafeDocs Portal — Browser-Based PDF Toolkit (Prototype)

> **Status: prototype, mid-refactor.** The repository holds three generations
> of the same idea (see [Repository layout](#repository-layout)). Only the
> standalone `index.html` works end-to-end today. The app is designed with
> privacy in mind, but it has **not** been assessed for GDPR or OSL compliance
> and is not used by any organisation.

## Problem

Staff who handle sensitive documents, for example in social services, often
need to merge PDFs, convert Word files or add a note to a page. The free online
tools for this upload files to unknown third-party servers. SafeDocs explores
doing those everyday operations **locally**, so documents never leave the
user's machine.

## Key features (working version: `index.html`)

- Merge several PDFs in a chosen order
- Add a text overlay to a page of a PDF
- Convert Word (`.docx`) to PDF
- Extract text from a PDF into a Word-compatible document
- Combine JPG/PNG images into a PDF

All processing happens in the browser with
[pdf-lib](https://pdf-lib.js.org/) and [mammoth](https://github.com/mwilliamson/mammoth.js).
Files are not uploaded anywhere.

## Quick start

Open `index.html` in a modern browser, or serve the folder:

```bash
npx serve .
```

Note: `index.html` loads Tailwind, pdf-lib and mammoth from public CDNs
(`cdn.tailwindcss.com`, `unpkg.com`). Document contents stay in the browser,
but the page itself needs internet access to load and depends on those CDNs.
See [MottagDocs](https://github.com/aliehsani4545-glitch/MottagDocs) for a
fully offline, single-file variant.

## Repository layout

| Path | What it is | State |
|---|---|---|
| `index.html` | Standalone client-side app (latest rewrite) | **Works** |
| `client/` | React 18 + Vite + TypeScript UI for a server-backed version | `npm run build` **fails** (61 type errors, mostly in unused files) |
| `server/` | Express + TypeScript API (`/api/pdf/*`) using pdf-lib, mammoth, docx | `npm run build` **fails** (24 type errors, mainly unused imports and a missing `sharp` dependency) |
| `server/src/security`, `server/src/services/{FileQueue,Conversion,Cleanup}*`, `server/src/routes/{pdfRoutes,convertRoutes,adminRoutes}.ts`, most of `client/src/pages` | Earlier "enterprise" design (LibreOffice queue, tmpfs shredding, admin API) | Not wired into the app |
| `docker-compose.yml`, `nginx/` | Container setup for the enterprise design | Not runnable as committed (no `client/Dockerfile`) |

## Technology stack

- **Standalone app:** HTML, vanilla JavaScript, Tailwind (CDN), pdf-lib, mammoth
- **Client (experimental):** React 18, Vite, TypeScript, React Router, Tailwind
- **Server (experimental):** Node.js, Express, TypeScript, multer, pdf-lib, mammoth, docx, helmet

## Running the experimental client/server

```bash
cd server && npm install && npm run dev    # http://localhost:5000
cd client && npm install && npm run dev    # http://localhost:5173
```

The dev servers start because they skip type-checking, but the production
builds currently fail (see table above).

## Testing

There are no automated tests.

## Known limitations

- Three overlapping implementations make the codebase hard to follow.
- CDN scripts are loaded without Subresource Integrity (SRI) hashes.
- "Edit PDF" adds a text overlay only. It does not edit existing text.
- PDF→Word extracts plain text and does not keep layout.

## Future improvements

1. Choose one architecture (client-only is the simplest and the most
   privacy-preserving) and move the unused code to an archive branch.
2. Bundle dependencies locally, or add SRI hashes, and add a strict
   Content-Security-Policy.
3. Add unit tests for the PDF operations.

## Author

**Ali Ahsani**: [LinkedIn](https://www.linkedin.com/in/ali-ahsani-646634230) · [GitHub](https://github.com/aliehsani4545-glitch)
