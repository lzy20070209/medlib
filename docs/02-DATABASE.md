# 第 2 部分：数据库表设计

## 1. 表总览

| 表名 | 用途 |
| --- | --- |
| `User` | 账号、角色、开关、有效期 |
| `Session` | 会话令牌哈希 |
| `Taxonomy` | 科目/章节/分类/题型/高频考点标签（单表 + kind 区分 + 自关联父级） |
| `Material` | 资料主表（含试看页数、会员专享、上下架、软删、浏览量） |
| `MaterialTaxonomy` | 资料与分类/标签的多对多关联 |
| `MaterialPage` | 文本/图片资料的页数据；PDF 页由 PDF.js 渲染，此表可为空 |
| `Favorite` | 收藏 |
| `History` | 浏览历史与阅读进度 |

## 2. 字段、类型、索引与关系

### User
| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String(cuid) | PK | |
| username | String | UNIQUE | 登录账号 |
| nickname | String | | 水印展示用 |
| passwordHash | String | | bcrypt cost10 |
| role | Enum(Role) | default USER | ADMIN / MEMBER / USER |
| isActive | Boolean | default true | 权限开关 |
| expiresAt | DateTime? | | 空=长期 |
| createdAt / updatedAt | DateTime | | |

### Session
| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String(cuid) | PK | |
| tokenHash | String | UNIQUE | sha256(随机token) |
| userId | String | FK→User, CASCADE | |
| expiresAt | DateTime | | 7 天 |
| createdAt | DateTime | | |

索引：`userId`

### Taxonomy
| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String(cuid) | PK | |
| name | String | | 名称 |
| kind | Enum(TaxonomyKind) | | SUBJECT/CHAPTER/CATEGORY/QUESTION_TYPE/TAG |
| parentId | String? | FK→Taxonomy, SET NULL | 章节属于科目 |
| sortOrder | Int | default 0 | |
| createdAt | DateTime | | |

索引：`(name, kind)` UNIQUE、`kind`

### Material
| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String(cuid) | PK | |
| title | String | | 标题 |
| description | String | default '' | 简介 |
| author | String | default '' | 作者 |
| fileType | Enum(FileType) | | PDF / IMAGE / TEXT |
| fileKey | String? | | 完整文件对象键 |
| trialFileKey | String? | | 试看 PDF 对象键 |
| coverUrl | String? | | 封面（外链或对象键） |
| pageCount | Int | default 0 | 总页数 |
| trialPages | Int | default 5 | 试看页数 |
| isMemberOnly | Boolean | default false | 会员专享 |
| isPublished | Boolean | default false | 上架 |
| isDeleted | Boolean | default false | 软删 |
| sortOrder | Int | default 0 | 推荐排序 |
| views | Int | default 0 | 浏览量 |
| uploadedById | String | FK→User | 上传者 |
| deletedAt | DateTime? | | 软删时间 |
| createdAt / updatedAt | DateTime | | |

索引：`(isDeleted, isPublished, sortOrder)`、`title`、`views`

### MaterialTaxonomy
复合主键 `(materialId, taxonomyId)`，双 FK CASCADE；索引 `taxonomyId`。

### MaterialPage
| 字段 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String(cuid) | PK | |
| materialId | String | FK→Material, CASCADE | |
| pageNumber | Int | | 页序 |
| text | String? | | 文本内容 |
| imageKey | String? | | 图片对象键 |

唯一索引 `(materialId, pageNumber)`。

### Favorite
复合主键 `(userId, materialId)`，双 FK CASCADE，`createdAt`。

### History
复合主键 `(userId, materialId)`，双 FK CASCADE；`lastPage`、`progress`、`updatedAt`；索引 `(userId, updatedAt)`。

## 3. 完整 Prisma Schema（文件：`prisma/schema.prisma`）

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  USER
  MEMBER
}

enum TaxonomyKind {
  SUBJECT
  CHAPTER
  CATEGORY
  QUESTION_TYPE
  TAG
}

enum FileType {
  PDF
  IMAGE
  TEXT
}

model User {
  id           String    @id @default(cuid())
  username     String    @unique
  nickname     String
  passwordHash String
  role         Role      @default(USER)
  isActive     Boolean   @default(true)
  expiresAt    DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  sessions     Session[]
  favorites    Favorite[]
  histories    History[]
  materials    Material[] @relation("Uploader")
}

model Session {
  id        String   @id @default(cuid())
  tokenHash String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([userId])
}

model Taxonomy {
  id        String             @id @default(cuid())
  name      String
  kind      TaxonomyKind
  parentId  String?
  parent    Taxonomy?          @relation("TaxonomyTree", fields: [parentId], references: [id], onDelete: SetNull)
  children  Taxonomy[]         @relation("TaxonomyTree")
  sortOrder Int                @default(0)
  createdAt DateTime           @default(now())
  materials MaterialTaxonomy[]

  @@unique([name, kind])
  @@index([kind])
}

model Material {
  id           String             @id @default(cuid())
  title        String
  description  String             @default("")
  author       String             @default("")
  fileType     FileType
  fileKey      String?
  trialFileKey String?
  coverUrl     String?
  pageCount    Int                @default(0)
  trialPages   Int                @default(5)
  isMemberOnly Boolean            @default(false)
  isPublished  Boolean            @default(false)
  isDeleted    Boolean            @default(false)
  sortOrder    Int                @default(0)
  views        Int                @default(0)
  uploadedById String
  uploadedBy   User               @relation("Uploader", fields: [uploadedById], references: [id])
  taxonomies   MaterialTaxonomy[]
  pages        MaterialPage[]
  favorites    Favorite[]
  histories    History[]
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt
  deletedAt    DateTime?

  @@index([isDeleted, isPublished, sortOrder])
  @@index([title])
  @@index([views])
}

model MaterialTaxonomy {
  materialId String
  taxonomyId String
  material   Material @relation(fields: [materialId], references: [id], onDelete: Cascade)
  taxonomy   Taxonomy @relation(fields: [taxonomyId], references: [id], onDelete: Cascade)

  @@id([materialId, taxonomyId])
  @@index([taxonomyId])
}

model MaterialPage {
  id         String   @id @default(cuid())
  materialId String
  material   Material @relation(fields: [materialId], references: [id], onDelete: Cascade)
  pageNumber Int
  text       String?
  imageKey   String?

  @@unique([materialId, pageNumber])
}

model Favorite {
  userId     String
  materialId String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  material   Material @relation(fields: [materialId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())

  @@id([userId, materialId])
}

model History {
  userId     String
  materialId String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  material   Material @relation(fields: [materialId], references: [id], onDelete: Cascade)
  lastPage   Int      @default(1)
  progress   Float    @default(0)
  updatedAt  DateTime @updatedAt

  @@id([userId, materialId])
  @@index([userId, updatedAt])
}
```

## 4. 等价建表 SQL（可直接执行）

```sql
CREATE TYPE "Role" AS ENUM ('ADMIN','USER','MEMBER');
CREATE TYPE "TaxonomyKind" AS ENUM ('SUBJECT','CHAPTER','CATEGORY','QUESTION_TYPE','TAG');
CREATE TYPE "FileType" AS ENUM ('PDF','IMAGE','TEXT');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "username" TEXT NOT NULL UNIQUE,
  "nickname" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Session" (
  "id" TEXT PRIMARY KEY,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

CREATE TABLE "Taxonomy" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "kind" "TaxonomyKind" NOT NULL,
  "parentId" TEXT REFERENCES "Taxonomy"("id") ON DELETE SET NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Taxonomy_name_kind_key" UNIQUE ("name","kind")
);
CREATE INDEX "Taxonomy_kind_idx" ON "Taxonomy"("kind");

CREATE TABLE "Material" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "author" TEXT NOT NULL DEFAULT '',
  "fileType" "FileType" NOT NULL,
  "fileKey" TEXT,
  "trialFileKey" TEXT,
  "coverUrl" TEXT,
  "pageCount" INTEGER NOT NULL DEFAULT 0,
  "trialPages" INTEGER NOT NULL DEFAULT 5,
  "isMemberOnly" BOOLEAN NOT NULL DEFAULT false,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "views" INTEGER NOT NULL DEFAULT 0,
  "uploadedById" TEXT NOT NULL REFERENCES "User"("id"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3)
);
CREATE INDEX "Material_pub_idx" ON "Material"("isDeleted","isPublished","sortOrder");
CREATE INDEX "Material_title_idx" ON "Material"("title");
CREATE INDEX "Material_views_idx" ON "Material"("views");

CREATE TABLE "MaterialTaxonomy" (
  "materialId" TEXT NOT NULL REFERENCES "Material"("id") ON DELETE CASCADE,
  "taxonomyId" TEXT NOT NULL REFERENCES "Taxonomy"("id") ON DELETE CASCADE,
  PRIMARY KEY ("materialId","taxonomyId")
);
CREATE INDEX "MaterialTaxonomy_taxonomyId_idx" ON "MaterialTaxonomy"("taxonomyId");

CREATE TABLE "MaterialPage" (
  "id" TEXT PRIMARY KEY,
  "materialId" TEXT NOT NULL REFERENCES "Material"("id") ON DELETE CASCADE,
  "pageNumber" INTEGER NOT NULL,
  "text" TEXT,
  "imageKey" TEXT,
  CONSTRAINT "MaterialPage_materialId_pageNumber_key" UNIQUE ("materialId","pageNumber")
);

CREATE TABLE "Favorite" (
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "materialId" TEXT NOT NULL REFERENCES "Material"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId","materialId")
);

CREATE TABLE "History" (
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "materialId" TEXT NOT NULL REFERENCES "Material"("id") ON DELETE CASCADE,
  "lastPage" INTEGER NOT NULL DEFAULT 1,
  "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId","materialId")
);
CREATE INDEX "History_user_updated_idx" ON "History"("userId","updatedAt");
```

## 5. 全文搜索性能扩展（可选增强）

正文搜索默认走 `MaterialPage.text ILIKE`。资料量大时增加 pg_trgm 索引：

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "MaterialPage_text_trgm_idx" ON "MaterialPage" USING GIN ("text" gin_trgm_ops);
CREATE INDEX "Material_title_trgm_idx" ON "Material" USING GIN ("title" gin_trgm_ops);
```

若需真正的 `tsvector` 全文索引，可在迁移中增加生成列与 GIN 索引，并把搜索接口改为 `plainto_tsquery('simple', $1)` 查询；本系统默认实现使用模糊匹配，便于本地与 Supabase 直接运行。
