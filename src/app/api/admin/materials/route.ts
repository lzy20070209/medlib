import { NextRequest } from 'next/server';
import { FileType, Prisma } from '@prisma/client';
import { handle, ok, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { saveUploadedFiles } from '@/lib/materialService';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim();
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(sp.get('pageSize') || 20)));
    const includeDeleted = sp.get('includeDeleted') === 'true';

    const and: Prisma.MaterialWhereInput[] = [];
    if (q) and.push({ OR: [{ title: { contains: q, mode: 'insensitive' } }] });
    if (!includeDeleted) and.push({ isDeleted: false });

    const [rows, total] = await Promise.all([
      prisma.material.findMany({
        where: { AND: and },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { taxonomies: { include: { taxonomy: true } } },
      }),
      prisma.material.count({ where: { AND: and } }),
    ]);

    return ok({
      items: rows.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        author: m.author,
        fileType: m.fileType,
        coverUrl: m.coverUrl,
        fileKey: m.fileKey,
        pageCount: m.pageCount,
        trialPages: m.trialPages,
        isMemberOnly: m.isMemberOnly,
        isPublished: m.isPublished,
        isDeleted: m.isDeleted,
        sortOrder: m.sortOrder,
        views: m.views,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
        taxonomies: m.taxonomies.map((mt) => ({
          id: mt.taxonomy.id,
          name: mt.taxonomy.name,
          kind: mt.taxonomy.kind,
        })),
      })),
      total,
      page,
      pageSize,
    });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const form = await req.formData();

    const title = String(form.get('title') || '').trim();
    const description = String(form.get('description') || '');
    const author = String(form.get('author') || '');
    const fileType = String(form.get('fileType') || 'PDF') as FileType;
    const trialPages = Number(form.get('trialPages') ?? 5);
    const sortOrder = Number(form.get('sortOrder') ?? 0);
    const isMemberOnly = String(form.get('isMemberOnly') || 'false') === 'true';
    const isPublished = String(form.get('isPublished') || 'false') === 'true';
    const coverUrl = String(form.get('coverUrl') || '') || null;
    const taxonomyIds = String(form.get('taxonomyIds') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!title) throw new ApiError(400, 'VALIDATION_ERROR', '标题不能为空');
    if (!['PDF', 'IMAGE', 'TEXT'].includes(fileType)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '文件类型不正确');
    }
    if (!Number.isFinite(trialPages) || trialPages < 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', '试看页数不正确');
    }

    const entries = [...form.getAll('file'), ...form.getAll('files')];
    const files = entries.filter(
      (e): e is File => typeof e !== 'string' && (e as File).size > 0,
    );
    if (files.length === 0) throw new ApiError(400, 'VALIDATION_ERROR', '请至少上传一个文件');

    const material = await prisma.material.create({
      data: {
        title,
        description,
        author,
        fileType,
        trialPages,
        sortOrder,
        isMemberOnly,
        isPublished,
        coverUrl,
        uploadedById: admin.id,
      },
    });

    try {
      const saved = await saveUploadedFiles(material.id, fileType, files, trialPages);
      await prisma.material.update({
        where: { id: material.id },
        data: {
          pageCount: saved.pageCount,
          fileKey: saved.fileKey,
          trialFileKey: saved.trialFileKey,
        },
      });
      if (taxonomyIds.length) {
        await prisma.materialTaxonomy.createMany({
          data: taxonomyIds.map((id) => ({ materialId: material.id, taxonomyId: id })),
          skipDuplicates: true,
        });
      }
      return ok({
        id: material.id,
        title,
        pageCount: saved.pageCount,
        trialFileKey: saved.trialFileKey,
      });
    } catch (e) {
      await prisma.material.delete({ where: { id: material.id } }).catch(() => {});
      throw e;
    }
  });
}
