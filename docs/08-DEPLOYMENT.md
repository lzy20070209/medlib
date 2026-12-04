# 第 8 部分：部署教程

本教程以「本地 PostgreSQL + 本地私有文件目录」最简方案为主（无需任何外部账号），并附 Supabase/MinIO 的切换说明。命令均在 `medlib/` 目录下执行。

## 0. 前置要求

- Node.js 18.18+（本机为 22.13.0，满足）
- PostgreSQL 14+（本地或 Docker）
- pnpm / npm 任一

## 1. 安装依赖

```bash
cd medlib
cp .env.example .env       # 生成本地配置
npm install                # 安装依赖，postinstall 会自动复制 PDF.js worker 到 public/
```

若 `npm install` 因网络慢，可加镜像：
```bash
npm install --registry=https://registry.npmmirror.com
```

## 2. 准备数据库

### 方案 A：本机已安装 PostgreSQL

```bash
# 以 postgres 用户进入
sudo -u postgres psql -c "CREATE USER medlib WITH PASSWORD 'medlib';"
sudo -u postgres psql -c "CREATE DATABASE medlib OWNER medlib;"
```

`.env` 中确认：
```
DATABASE_URL="postgresql://medlib:medlib@localhost:5432/medlib?schema=public"
```

### 方案 B：Docker

```bash
docker run -d --name medlib-pg \
  -e POSTGRES_USER=medlib \
  -e POSTGRES_PASSWORD=medlib \
  -e POSTGRES_DB=medlib \
  -p 5432:5432 \
  postgres:16
```

## 3. 初始化表结构

```bash
npx prisma db push       # 按 schema 建表（推荐小白用这个）
npx prisma generate      # 生成 Prisma Client
```

如需版本化迁移，改用：
```bash
npx prisma migrate dev --name init
```

## 4. 配置对象存储（默认本地私有目录，无需外部服务）

`.env` 保持：
```
STORAGE_DRIVER="local"
LOCAL_STORAGE_DIR="./.private-storage"
SESSION_SECRET="请改成一长串随机字符"
```

> 本地驱动把文件写到项目下的 `.private-storage/`，**不在 `public/` 内**，浏览器无法直链访问；只能通过后端签发的 5 分钟短时 URL 经 `/api/files` 读取。请在 `.gitignore` 中加入 `.private-storage` 和 `.env`。

### 切换到 Supabase Storage / MinIO（可选）

```bash
# Supabase：在后台 Storage 新建私有 bucket，拿到 URL 与 service keys
STORAGE_DRIVER="s3"
S3_ENDPOINT="https://<project>.supabase.co/storage/v1"
S3_REGION="auto"
S3_BUCKET="medlib-private"
S3_ACCESS_KEY="<service_role key 前半>"
S3_SECRET_KEY="<service_role key 后半 或 JWT secret>"
S3_FORCE_PATH_STYLE="false"
```
MinIO 类似，`S3_ENDPOINT` 填 MinIO 地址，`S3_FORCE_PATH_STYLE="true"`。

## 5. 创建管理员账号

```bash
npm run db:seed
```
按 `.env` 中的 `ADMIN_USERNAME/PASSWORD` 创建（默认 admin / admin123）。脚本会重置已存在管理员的密码与权限。

## 6. 启动应用

开发模式：
```bash
npm run dev
# 访问 http://localhost:3000
```

生产模式：
```bash
npm run build
npm start
# 访问 http://localhost:3000
```

如需局域网/手机访问，确保监听 `0.0.0.0`（`package.json` 的脚本已带 `-H 0.0.0.0`），并用 `http://<云电脑IP>:3000`。

### 用 Nginx + HTTPS 对外（可选）

```nginx
server {
  listen 443 ssl;
  server_name your.domain.com;
  ssl_certificate /path/fullchain.pem;
  ssl_certificate_key /path/privkey.pem;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
  }
}
```
`NODE_ENV=production` 下会话 Cookie 带 `secure` 标志，必须 HTTPS。

## 7. 上传第一份资料

1. 浏览器打开 `http://localhost:3000/login`，用 admin / admin123 登录。
2. 进入「管理后台 → 分类管理」，先建一个科目（如「内科学」）、一个标签（如「高频考点」）。
3. 进入「资料管理 → 新增资料」：
   - 填写标题、作者、简介；
   - 文件类型选 PDF，选择本地 PDF 文件；
   - 设置试看页数（如 5）；
   - 勾选分类/标签；
   - 如需会员专享勾选「会员专享」；
   - 勾选「立即上架」；
   - 点「保存」。
4. 回到前台首页即可看到该资料，点开阅读。

> 文本资料选 TXT（按分页符 `\f` 或每 1200 字自动分页）；图片资料选多张图片，每张为一页。

## 8. 给同学开账号

1. 「管理后台 → 用户管理 → 新增账号」。
2. 填写账号、昵称、密码（≥6 位）。
3. 角色选「授权会员」（可读全部）或「普通用户」（仅试看）。
4. 设置有效期（留空长期），勾选「开通权限」。
5. 点「创建账号」，把账号密码线下发给同学。
6. 关闭权限：在用户列表点当前「已开通」按钮即切换为「已关闭」，该同学**下一次请求立即失效**。

## 9. 常见问题

- **PDF 打不开/空白**：确认 `public/pdf.worker.min.mjs` 存在（由 postinstall 生成）；若缺失，手动执行 `node scripts/copy-pdf-worker.mjs`。
- **搜索中文无结果**：确认数据库支持 `contains`（ILIKE），PostgreSQL 默认支持。
- **上传报错文件过大**：Next.js 默认无请求体大小限制（Route Handler 用 Request.formData），但反向代理可能限制，按需调 `client_max_body_size`。
- **Cookie 不生效**：生产环境需 HTTPS（secure Cookie）；本地开发用 http 正常。
- **权限修改后仍可读**：刷新页面；会话每次请求都会查库校验 isActive/有效期。
