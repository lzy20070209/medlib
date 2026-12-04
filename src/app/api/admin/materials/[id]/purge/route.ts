import { handle, ok } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deleteObject } from '@/lib/storage';

export const runtime = 'nodejs';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const m = await prisma.material.findUnique({
      where: { id: params.id },
      include: { pages: true },
    });
    if (!m) return ok({ success: true });

    if (m.fileKey) await deleteObject(m.fileKey).catch(() => {});
    if (m.trialFileKey) await deleteObject(m.trialFileKey).catch(() => {});
    for (const p of m.pages) {
      if (p.imageKey) await deleteObject(p.imageKey).catch(() => {});
    }

    await prisma.material.delete({ where: { id: params.id } });
    return ok({ success: true });
  });
}
