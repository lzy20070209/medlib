import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().min(1, '请输入账号').max(64),
  password: z.string().min(1, '请输入密码').max(128),
});

export const userCreateSchema = z.object({
  username: z.string().min(1, '账号不能为空').max(64),
  nickname: z.string().min(1, '昵称不能为空').max(64),
  password: z.string().min(6, '密码至少 6 位').max(128),
  role: z.enum(['ADMIN', 'MEMBER', 'USER']).default('USER'),
  isActive: z.boolean().default(true),
  expiresAt: z.string().nullable().optional(),
});

export const userUpdateSchema = z.object({
  nickname: z.string().min(1).max(64).optional(),
  role: z.enum(['ADMIN', 'MEMBER', 'USER']).optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().nullable().optional(),
  password: z.string().min(6).max(128).optional(),
});

export const taxonomySchema = z.object({
  name: z.string().min(1, '名称不能为空').max(64),
  kind: z.enum(['SUBJECT', 'CHAPTER', 'CATEGORY', 'QUESTION_TYPE', 'TAG']),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export const materialMetaSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200).optional(),
  description: z.string().max(2000).optional(),
  author: z.string().max(100).optional(),
  coverUrl: z.string().nullable().optional(),
  pageCount: z.number().int().min(0).optional(),
  trialPages: z.number().int().min(0).max(10000).optional(),
  isMemberOnly: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  taxonomyIds: z.array(z.string()).optional(),
});

export const historySchema = z.object({
  lastPage: z.number().int().min(1),
  progress: z.number().min(0).max(1),
});
