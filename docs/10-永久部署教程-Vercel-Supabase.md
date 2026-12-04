# 永久部署教程：Vercel + Supabase

> 目标：拿到一个形如 `https://你的项目名.vercel.app` 的稳定网址，手机和电脑都能长期访问。
>
> 全程**不用敲命令**，只需在浏览器里点按钮、复制粘贴。
>
> 预计耗时 20–30 分钟。注册账号需要你的邮箱验证，这一步必须由你本人完成。

---

## 开始前：我已经帮你做好的部分

| 项目 | 状态 |
| --- | --- |
| 系统源代码 | 已准备好，含云端所需全部配置 |
| Vercel 配置文件 `vercel.json` | 已生成 |
| Supabase 建表 + 管理员初始化 SQL | 已生成（`docs/supabase-init.sql`） |
| 云端环境变量模板 | 已生成（`.env.vercel.example`） |
| 代码压缩包 | `medlib-deploy.zip`（在 /workspace 目录） |
| 管理员账号 | `admin` / `admin123`（已在 SQL 里预置） |

**你需要自己做的三件事**：注册 GitHub、注册 Supabase、注册 Vercel。这三个都要邮箱验证，我无法代替。

---

## 第一步：把代码放到 GitHub（约 5 分钟）

### 1.1 注册 GitHub

1. 打开 **https://github.com/signup**
2. 依次填写：邮箱 → 密码 → 用户名（例如 `yourname-medlib`）→ 点 **Continue**
3. 去你的邮箱收验证邮件，输入 6 位验证码 → 点 **Verify**
4. 一路点 **Next / Skip / Submit** 完成注册

### 1.2 新建一个仓库

1. 登录后，点右上角 **「+」** → **New repository**
2. Repository name 填：`medlib`
3. Description 可填：`个人医学资料管理系统`（可不填）
4. 选择 **Public**（Vercel 免费版导入最省事；介意的话选 Private 也可以）
5. **不要**勾选 "Add a README"、".gitignore"、"License"（保持空仓库）
6. 点 **Create repository**

### 1.3 上传代码（网页拖拽，不用命令行）

1. 在云电脑里下载 `medlib-deploy.zip`，解压得到 `medlib` 文件夹
2. 在你刚建好的空仓库页面，找到提示文字 **"or drag and drop"**
3. 打开解压后的 `medlib` 文件夹，**用鼠标全选里面所有文件和文件夹**（Ctrl+A）
4. 拖拽到网页的上传区域，等待上传完成
   - 如果文件较多，可分批拖（先拖文件夹，再拖根目录下的文件）
   - 确认这些都在：`.env.vercel.example`、`vercel.json`、`package.json`、`prisma` 文件夹、`src` 文件夹、`docs` 文件夹
5. 页面下方 Commit message 填 `initial commit`，点 **Commit changes**

> 检查：仓库页面能看到 `src`、`prisma`、`docs` 等文件夹，就成功了。

---

## 第二步：配置 Supabase 数据库和私有文件存储（约 10 分钟）

### 2.1 注册并创建项目

1. 打开 **https://supabase.com** → 点 **Start your project**
2. 点 **Sign in** → 选 **GitHub** 登录（用第一步的账号，一键授权）
3. 进入控制台后点 **New project**
4. 填写：
   - Name：`medlib`
   - Database Password：设一个强密码（**务必复制保存**，后面要用）
   - Region：选 **Southeast Asia (Singapore)**（离中国近，速度快）
5. 点 **Create new project**，等待 1–2 分钟初始化完成

### 2.2 执行建表 SQL（含管理员账号）

1. 左侧菜单点 **SQL Editor**（图标像数据库）
2. 点 **New query**
3. 打开云电脑里的 `medlib/docs/supabase-init.sql`，**复制全部内容**
4. 粘贴到 SQL 编辑框，点右下角 **Run**（或按 Ctrl+Enter）
5. 看到 **Success. No rows returned** 或类似成功提示即可
6. 验证：点左侧 **Table Editor**，应能看到 `User`、`Material`、`Session` 等 8 张表；点开 `User` 表能看到 `admin` 这一行

### 2.3 创建私有文件桶

1. 左侧菜单点 **Storage**
2. 点 **New bucket**
3. 填写：
   - Name：`medlib-private`（记住这个名字）
   - **取消勾选** "Public bucket"（必须是私有！这是防盗版的关键）
4. 点 **Create bucket**

### 2.4 开启 S3 兼容并生成密钥

1. 左侧 **Storage** → 上方切到 **Configuration**（或 **Settings**）→ 点 **S3**
2. 打开开关 **Enable connection via S3 protocol**（如果有）
3. 在这个页面记下三项：
   - **Endpoint**：形如 `https://abcdefgh.storage.supabase.co/storage/v1/s3`
   - **Region**：形如 `ap-southeast-1`
4. 找到 **Access keys** 区域 → 点 **New access key** / **Generate new key**
   - Description 填 `medlib-server`
   - 点 **Create**
   - **立刻复制** Access Key ID 和 Secret Access Key（Secret **只显示一次**）

### 2.5 获取数据库连接串

1. 左侧点 **Project Settings**（齿轮图标）→ **Database**
2. 找到 **Connection string** 区域，切换到 **URI** 标签
3. 找到 **Transaction pooler**（端口 6543）那一行的连接串，复制
4. 把里面的 `[YOUR-PASSWORD]` 换成 2.1 设的 Database Password
   - 最终形如：`postgresql://postgres.abcdefgh:你的密码@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`
5. 临时粘贴到记事本，第四步要用

---

## 第三步：导入 Vercel 并部署（约 8 分钟）

### 3.1 注册 Vercel

1. 打开 **https://vercel.com/signup**
2. 点 **Continue with GitHub** → 授权 Vercel 访问你的 GitHub
3. 完成注册（可能要填姓名、用途，随便选 "Personal"）

### 3.2 导入项目

1. 进入 Vercel 控制台，点 **Add New...** → **Project**
2. 在 Import Git Repository 列表里找到 `medlib` → 点 **Import**
   - 如果没看到，点 **Adjust GitHub App Permissions** 授权仓库
3. 进入配置页：
   - Project Name：`medlib`（最终网址就是 `medlib.vercel.app`；想换名字随意）
   - Framework Preset：应自动识别为 **Next.js**
   - Root Directory：`./`（默认）
   - Build / Output 设置：保持默认
4. **先不要点 Deploy**，往下滚动找到 **Environment Variables**

### 3.3 填写环境变量（最关键）

逐条添加以下变量。每条：点 **Add** → 左边填 Name，右边填 Value → 点 **Add** 保存。

| Name | Value | 从哪来 |
| --- | --- | --- |
| `DATABASE_URL` | 2.5 步的连接串（已替换密码） | Supabase Database 设置 |
| `SESSION_SECRET` | 任意 32 位以上随机字符串 | 可让用户打开 `https://www.uuidgenerator.net/` 复制一个 UUID 用两次拼起来 |
| `STORAGE_DRIVER` | `s3` | 固定值 |
| `S3_ENDPOINT` | 2.4 步的 Endpoint | Supabase S3 配置页 |
| `S3_REGION` | 2.4 步的 Region，如 `ap-southeast-1` | Supabase S3 配置页 |
| `S3_BUCKET` | `medlib-private` | 2.3 步建桶的名字 |
| `S3_ACCESS_KEY` | 2.4 步的 Access Key ID | Supabase S3 密钥 |
| `S3_SECRET_KEY` | 2.4 步的 Secret Access Key | Supabase S3 密钥 |
| `S3_FORCE_PATH_STYLE` | `true` | 固定值 |

> 全部添加完，核对一遍有没有漏。`DATABASE_URL` 和 `S3_*` 填错会导致部署后打不开资料。

### 3.4 部署

1. 点底部 **Deploy**
2. 等待 2–5 分钟，页面会显示构建日志
3. 看到 **Congratulations!** 和 **Visit** 按钮即成功
4. 点 **Visit**，或访问 `https://你的项目名.vercel.app/login`

---

## 第四步：验证与收尾

1. 打开 `https://你的项目名.vercel.app/login`
2. 输入 `admin` / `admin123` 登录
3. 进后台上传一份测试 PDF，再退出用普通用户登录，确认试看页数、水印正常
4. **立刻修改管理员密码**：后台 → 用户管理 → 编辑 admin → 改密码

---

## 常见问题（遇到问题先看这里）

| 现象 | 原因与解决 |
| --- | --- |
| Deploy 失败，日志报 `Prisma` 相关错误 | `DATABASE_URL` 没填或格式不对，回 3.3 检查，改完在 Vercel 项目 **Deployments** 里点 **Redeploy** |
| 登录后资料列表空白 | 2.2 的 SQL 没执行成功，回 Supabase SQL Editor 重新执行 `supabase-init.sql` |
| 上传文件报错 403 / Access Denied | S3 密钥填错，或桶不是私有的；回 2.4 重新生成密钥，回 3.3 更新环境变量后 Redeploy |
| 打开 PDF 一直转圈 | `S3_ENDPOINT` 要用带 `storage.` 的直接域名（`https://xxx.storage.supabase.co/...`），不要用 `xxx.supabase.co` |
| 环境变量改了没生效 | Vercel 改环境变量后需要手动重启：Deployments → 最新一条 → **Redeploy** |
| 想换网址 | Vercel 项目 Settings → General → Project Name 改名，或绑定自己的域名 |

---

## 安全提醒

- `admin123` 是初始密码，上线后**第一时间修改**。
- Supabase 的 Database Password 和 S3 Secret Key 只存在 Vercel 环境变量里，**不要**写进代码、不要发给我、不要传到 GitHub。
- 桶必须保持 Private。任何把它改成 Public 的操作都会让防盗版失效。
- Vercel 免费版和 Supabase 免费版都有额度限制，个人复习完全够用。
