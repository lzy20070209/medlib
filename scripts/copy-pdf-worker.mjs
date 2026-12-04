// postinstall：把 pdfjs-dist 的 worker 复制到 public/，供浏览器本地加载（不依赖 CDN）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [
  'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
  'node_modules/pdfjs-dist/build/pdf.worker.min.js',
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.js',
];

let src = null;
for (const rel of candidates) {
  const abs = path.join(root, rel);
  if (fs.existsSync(abs)) {
    src = abs;
    break;
  }
}

if (!src) {
  console.warn('[copy-pdf-worker] 未找到 pdfjs worker，阅读器将尝试在线加载。');
  process.exit(0);
}

const destDir = path.join(root, 'public');
fs.mkdirSync(destDir, { recursive: true });
const dest = path.join(destDir, path.basename(src));
fs.copyFileSync(src, dest);
console.log(`[copy-pdf-worker] 已复制 ${path.basename(src)} -> public/`);
