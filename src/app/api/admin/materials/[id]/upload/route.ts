import { handle, ok, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { saveUploadedFiles } from '@/lib/materialService';
import { deleteObject } from '@/lib/storage';
import type { FileType } from '@prisma/client';

export const runtime = 'nodejs';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const m = await prisma.material.findUnique({ where: { id: params.id } });
    if (!m) throw new ApiError(404, 'NOT_FOUND', '资料不存在');

    const form = await req.formData();
    const fileType = (String(form.get('fileType') || m.fileType) || m.fileType) as FileType;
    const trialPages = Number(form.get('trialPages') ?? m.trialPages);

    const entries = [...form.getAll('file'), ...form.getAll('files')];
    const files = entries.filter(
      (e): e is File => typeof e !== 'string' && (e as File).size > 0,
    );
    if (files.length === 0) throw new ApiError(400, 'VALIDATION_ERROR', '请至少上传一个文件');

    if (m.fileKey) await deleteObject(m.fileKey).catch(() => {});
    if (m.trialFileKey) await deleteObject(m.trialFileKey).catch(() => {});

    const saved = await saveUploadedFiles(m.id, fileType, files, trialPages);
    await prisma.material.update({
      where: { id: m.id },
      data: {
        fileType,
        trialPages,
        pageCount: saved.pageCount,
        fileKey: saved.fileKey,
        trialFileKey: saved.trialFileKey,
      },
    });

    return ok({ id: m.id, pageCount: saved.pageCount, trialFileKey: saved.trialFileKey });
  });
}
