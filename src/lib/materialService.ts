import { PDFDocument } from 'pdf-lib';
import { prisma } from './prisma';
import { putObject, getObjectBuffer } from './storage';
import type { FileType } from '@prisma/client';

function splitText(text: string): string[] {
  if (text.includes('\f')) {
    return text.split('\f').filter((p) => p.trim().length > 0);
  }
  const size = 1200;
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
  return chunks.length ? chunks : [''];
}

function extOf(name: string): string {
  const m = name.match(/\.([a-zA-Z0-9]+)$/);
  return m ? m[1].toLowerCase() : 'bin';
}

export async function buildTrialPdf(full: Buffer, trialPages: number): Promise<Buffer> {
  const src = await PDFDocument.load(full);
  const out = await PDFDocument.create();
  const total = src.getPageCount();
  const n = Math.min(Math.max(trialPages, 0), total);
  if (n > 0) {
    const copied = await out.copyPages(src, Array.from({ length: n }, (_, i) => i));
    copied.forEach((p) => out.addPage(p));
  }
  return Buffer.from(await out.save());
}

export type SavedFiles = {
  pageCount: number;
  fileKey: string | null;
  trialFileKey: string | null;
};

/**
 * 保存上传文件并建立页记录。material 必须已创建。
 */
export async function saveUploadedFiles(
  materialId: string,
  fileType: FileType,
  files: File[],
  trialPages: number,
): Promise<SavedFiles> {
  const prefix = `materials/${materialId}`;

  if (fileType === 'PDF') {
    const file = files[0];
    const buf = Buffer.from(await file.arrayBuffer());
    const pdf = await PDFDocument.load(buf);
    const pageCount = pdf.getPageCount();
    const fileKey = await putObject(`${prefix}/full.pdf`, buf, 'application/pdf');
    const trialBuf = await buildTrialPdf(buf, trialPages);
    const trialFileKey = await putObject(`${prefix}/trial.pdf`, trialBuf, 'application/pdf');
    return { pageCount, fileKey, trialFileKey };
  }

  if (fileType === 'TEXT') {
    const file = files[0];
    const text = Buffer.from(await file.arrayBuffer()).toString('utf8');
    const pages = splitText(text);
    await prisma.materialPage.deleteMany({ where: { materialId } });
    for (let i = 0; i < pages.length; i++) {
      await prisma.materialPage.create({
        data: { materialId, pageNumber: i + 1, text: pages[i] },
      });
    }
    const fileKey = await putObject(
      `${prefix}/source.txt`,
      Buffer.from(text, 'utf8'),
      'text/plain; charset=utf-8',
    );
    return { pageCount: pages.length, fileKey, trialFileKey: null };
  }

  // IMAGE：每个文件一页，按文件名排序
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
  await prisma.materialPage.deleteMany({ where: { materialId } });
  let count = 0;
  for (const file of sorted) {
    const buf = Buffer.from(await file.arrayBuffer());
    const key = await putObject(
      `${prefix}/pages/${String(count + 1).padStart(4, '0')}.${extOf(file.name)}`,
      buf,
      file.type || 'application/octet-stream',
    );
    await prisma.materialPage.create({
      data: { materialId, pageNumber: count + 1, imageKey: key },
    });
    count += 1;
  }
  return { pageCount: count, fileKey: null, trialFileKey: null };
}

/**
 * 当 trialPages 变化或重新上传 PDF 时，重建试看 PDF。
 */
export async function regenerateTrial(
  materialId: string,
  fileKey: string,
  trialPages: number,
): Promise<string> {
  const full = await getObjectBuffer(fileKey);
  const trialBuf = await buildTrialPdf(full, trialPages);
  return putObject(`materials/${materialId}/trial.pdf`, trialBuf, 'application/pdf');
}
