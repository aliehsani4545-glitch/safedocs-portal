# SafeDocs Portal

A full-stack PDF toolkit — edit, merge, Word↔PDF, and image→PDF conversions, all processed server-side with no third-party uploads.

## Stack

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS
- **Backend:** Node.js + Express + TypeScript
- **PDF libs:** `pdf-lib`, `pdfjs-dist`, `mammoth`, `docx`

## Tools

| Tool | Route | Description |
|---|---|---|
| Merge PDF | `/merge` | Combine multiple PDFs, drag-to-reorder |
| Edit PDF | `/edit` | Add text overlay on any page |
| Word → PDF | `/word-to-pdf` | Convert .docx to PDF |
| PDF → Word | `/pdf-to-word` | Extract text to .docx |
| Image → PDF | `/image-to-pdf` | JPG/PNG → PDF |

## Getting Started

```bash
# Server
cd server && npm install && npm run dev

# Client (new terminal)
cd client && npm install && npm run dev
```

Server runs on **:5000**, client on **:5173**.

## Environment

Copy `.env.example` → `.env` and fill in values.

```env
PORT=5000
CLIENT_URL=http://localhost:5173
```

## Docker

```bash
docker-compose up --build
```
