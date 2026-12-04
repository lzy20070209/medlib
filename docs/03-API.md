# 第 3 部分：接口清单

统一约定：

- 请求体 JSON（除上传接口为 `multipart/form-data`）。
- 成功响应：`{ "ok": true, "data": ... }`
- 失败响应：`{ "ok": false, "error": { "code": "...", "message": "..." } }`
- 鉴权：除登录外均要求 httpOnly Cookie `medlib_session`；管理员接口额外要求 `role = ADMIN`。

## 错误码表

| code | HTTP | 含义 |
| --- | --- | --- |
| UNAUTHORIZED | 401 | 未登录或会话失效 |
| ACCOUNT_DISABLED | 403 | 账号被关闭或过期 |
| INVALID_CREDENTIALS | 401 | 账号或密码错误 |
| FORBIDDEN | 403 | 角色权限不足 |
| MEMBER_REQUIRED | 403 | 会员专享资料，需开通 |
| NOT_FOUND | 404 | 资源不存在 |
| VALIDATION_ERROR | 400 | 参数校验失败 |
| CONFLICT | 409 | 唯一键冲突（如用户名重复） |
| TRIAL_LIMIT | 403 | 超出试看范围 |
| INTERNAL | 500 | 服务端错误 |

---

## 3.1 认证

### POST /api/auth/login
- 入参：`{ username: string, password: string }`
- 出参：`{ id, username, nickname, role, expiresAt }`
- 鉴权：无
- 错误：`INVALID_CREDENTIALS`、`ACCOUNT_DISABLED`、`VALIDATION_ERROR`

### POST /api/auth/logout
- 入参：无
- 出参：`{ success: true }`
- 鉴权：登录
- 说明：删除 Session 记录并清除 Cookie

### GET /api/auth/me
- 入参：无
- 出参：`{ id, username, nickname, role, isActive, expiresAt, canReadAll }`
- 鉴权：登录
- 错误：`UNAUTHORIZED`

---

## 3.2 资料浏览与搜索

### GET /api/materials
- 查询参数：
  - `q` 关键词（匹配标题/简介/标签名/正文）
  - `subject` / `chapter` / `category` / `questionType` / `tag`：Taxonomy id 筛选
  - `sort`：`latest` | `popular` | `recommended`
  - `page`、`pageSize`
- 出参：
  ```
  {
    items: [{
      id, title, description, author, fileType, coverUrl,
      pageCount, isMemberOnly, views, sortOrder, createdAt,
      taxonomies: [{ id, name, kind }]
    }],
    total, page, pageSize
  }
  ```
- 鉴权：登录
- 错误：`UNAUTHORIZED`
- 说明：只返回 `isPublished=true && isDeleted=false`

### GET /api/materials/[id]
- 入参：路径 id
- 出参：资料详情（不含 fileKey、不含正文），含 `canReadAll`、`trialPages`、`pageCount`、`taxonomies`、当前用户是否收藏
- 鉴权：登录
- 错误：`NOT_FOUND`、`UNAUTHORIZED`

### GET /api/materials/[id]/read
- 入参：路径 id
- 出参：
  ```
  {
    material: { id, title, ... },
    canReadAll: boolean,
    trialPages: number,
    totalPageCount: number,
    visiblePageCount: number,
    pdfUrl: string | null,
    pages: [{ pageNumber, text, imageUrl }],
    watermark: string,
    locked: boolean
  }
  ```
- 鉴权：登录
- 错误：
  - `MEMBER_REQUIRED`：会员专享且非会员（响应体无任何正文/地址）
  - `NOT_FOUND`
- 规则：
  - ADMIN/MEMBER：`canReadAll=true`，PDF 返回完整文件签名 URL，图片/文本返回全部页
  - USER 读非专享：`canReadAll=false`，PDF 返回试看 PDF 签名 URL，图片/文本只返回前 `trialPages` 页，`locked=true`
  - 每次调用 `views + 1`，并 upsert History
  - 签名 URL 有效期 300 秒

---

## 3.3 收藏与历史

### POST /api/materials/[id]/favorite
- 入参：路径 id
- 出参：`{ favorited: boolean }`（toggle 语义）
- 鉴权：登录（非 ADMIN/MEMBER 返回 `FORBIDDEN`）
- 错误：`NOT_FOUND`、`FORBIDDEN`

### GET /api/me/favorites
- 入参：无
- 出参：`{ items: [{ id, title, coverUrl, fileType, isMemberOnly, createdAt }] }`
- 鉴权：登录（非会员 `FORBIDDEN`）

### GET /api/me/history
- 入参：无
- 出参：`{ items: [{ id, title, coverUrl, lastPage, progress, updatedAt }] }`
- 鉴权：登录（非会员 `FORBIDDEN`）

### PUT /api/me/history/[materialId]
- 入参：`{ lastPage: number, progress: number }`
- 出参：`{ success: true }`
- 鉴权：登录（非会员 `FORBIDDEN`）
- 错误：`VALIDATION_ERROR`

---

## 3.4 管理员 — 资料管理

### GET /api/admin/materials
- 查询参数：`page`、`pageSize`、`q`、`includeDeleted`
- 出参：`{ items: Material[], total, page, pageSize }`（含下架与软删资料）
- 鉴权：ADMIN

### POST /api/admin/materials
- 入参（`multipart/form-data`）：
  - `title`、`description`、`author`、`fileType`（PDF/IMAGE/TEXT）
  - `trialPages`、`sortOrder`
  - `isMemberOnly`、`isPublished`（字符串 `true`/`false`）
  - `coverUrl`（可选）
  - `taxonomyIds`：逗号分隔的 id
  - `file`：单个文件（PDF/TEXT）
  - `files`：多文件（IMAGE 时每个文件一页）
- 出参：`{ id, title, pageCount, trialFileKey }`
- 鉴权：ADMIN
- 错误：`VALIDATION_ERROR`、`INTERNAL`
- 规则：
  - PDF：读取页数，生成试看 PDF（前 `trialPages` 页），写 `fileKey` 与 `trialFileKey`
  - TEXT：按 `\f` 或 1200 字符切页写 `MaterialPage.text`
  - IMAGE：逐文件写对象存储与 `MaterialPage.imageKey`
  - 创建后默认 `isPublished` 按入参

### PATCH /api/admin/materials/[id]
- 入参（JSON）：任意可编辑字段 + `taxonomyIds`
- 出参：更新后的资料
- 鉴权：ADMIN
- 规则：若 `trialPages` 或 `fileType=PDF` 的完整文件变化，重新生成试看 PDF

### DELETE /api/admin/materials/[id]
- 入参：路径 id
- 出参：`{ success: true }`
- 鉴权：ADMIN
- 规则：软删（`isDeleted=true`、`isPublished=false`、`deletedAt=now`），对象文件保留

### POST /api/admin/materials/[id]/purge
- 入参：路径 id
- 出参：`{ success: true }`
- 鉴权：ADMIN
- 规则：删除对象存储中的完整/试看/图片文件，硬删数据库记录及关联

---

## 3.5 管理员 — 分类管理

### GET /api/admin/taxonomies
- 查询参数：`kind`（可选）
- 出参：`{ items: Taxonomy[] }`

### POST /api/admin/taxonomies
- 入参：`{ name, kind, parentId?, sortOrder? }`
- 出参：新建 Taxonomy
- 错误：`CONFLICT`（同名同类）

### PATCH /api/admin/taxonomies/[id]
- 入参：`{ name?, kind?, parentId?, sortOrder? }`
- 出参：更新后的 Taxonomy

### DELETE /api/admin/taxonomies/[id]
- 出参：`{ success: true }`
- 规则：子级 `parentId` 置空，资料关联级联删除

以上均要求 ADMIN。

---

## 3.6 管理员 — 用户管理

### GET /api/admin/users
- 查询参数：`page`、`pageSize`
- 出参：`{ items: [{ id, username, nickname, role, isActive, expiresAt, createdAt, favoriteCount, historyCount }], total }`

### POST /api/admin/users
- 入参：`{ username, nickname, password, role, isActive, expiresAt? }`
- 出参：`{ id, username, nickname, role }`
- 错误：`CONFLICT`、`VALIDATION_ERROR`

### GET /api/admin/users/[id]
- 出参：用户详情 + `histories`（浏览记录，含资料标题）

### PATCH /api/admin/users/[id]
- 入参：`{ nickname?, role?, isActive?, expiresAt?, password? }`
- 出参：更新后的用户
- 规则：`password` 存在则重新 bcrypt 哈希；`isActive=false` 或 `expiresAt` 过期立即影响下一次请求

以上均要求 ADMIN。

---

## 3.7 管理员 — 统计

### GET /api/admin/stats
- 出参：
  ```
  {
    userCount, materialCount, publishedCount,
    totalViews, favoriteCount,
    topMaterials: [{ id, title, views }],
    recentUsers: [{ id, username, createdAt }]
  }
  ```
- 鉴权：ADMIN

---

## 3.8 文件访问（签名流）

### GET /api/files
- 查询参数：`key`、`exp`、`sig`
- 出参：文件二进制流，`Content-Type: application/octet-stream`，`Cache-Control: private, no-store`
- 鉴权：HMAC 短时令牌（由签名 URL 携带，5 分钟有效），不单独校验会话
- 错误：403（签名无效或过期）
- 说明：仅本地存储驱动使用；S3 驱动直接返回对象存储 presigned URL
