# ───────────────────────────────────────────────────────────────────
# Stage 1: Build
# ───────────────────────────────────────────────────────────────────
FROM node:20-slim AS builder

WORKDIR /build

COPY package.json ./
COPY tsconfig.json ./

RUN npm install --frozen-lockfile

COPY src/ ./src/

RUN npm run build

# ───────────────────────────────────────────────────────────────────
# Stage 2: Runtime
# ───────────────────────────────────────────────────────────────────
FROM node:20-slim AS runtime

# Install system-level document processing tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    libreoffice-writer \
    libreoffice-calc \
    libreoffice-impress \
    libreoffice-common \
    ghostscript \
    qpdf \
    tesseract-ocr \
    tesseract-ocr-swe \
    fonts-liberation \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Create non-root application user
RUN groupadd --gid 1001 appgroup && \
    useradd --uid 1001 --gid appgroup --shell /bin/false --no-create-home appuser

WORKDIR /app

COPY --from=builder /build/dist ./dist
COPY --from=builder /build/node_modules ./node_modules
COPY package.json ./

# Create log directory with correct ownership
RUN mkdir -p /app/logs && chown appuser:appgroup /app/logs

# temp directory is a tmpfs mount injected by Docker Compose at runtime.
# We create the mount point here so the directory path exists in the image layer.
RUN mkdir -p /app/dist/temp && chown appuser:appgroup /app/dist/temp

USER appuser

EXPOSE 3001

CMD ["node", "dist/index.js"]
