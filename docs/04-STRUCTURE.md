# 第 4 部分：项目目录结构

```
medlib/
├── docs/                              # 本文档（PRD/DB/API/结构/部署/测试）
│   ├── 01-PRD.md
│   ├── 02-DATABASE.md
│   ├── 03-API.md
│   ├── 04-STRUCTURE.md
│   ├── 08-DEPLOYMENT.md
│   └── 09-TESTING.md
├── prisma/
│   ├── schema.prisma                  # 数据模型（见第 2 部分）
│   ├── seed.ts                        # 初始化脚本：创建管理员 admin
│   └── migrations/                    # 迁移目录
├── scripts/
│   └── copy-pdf-worker.mjs            # postinstall：复制 PDF.js worker 到 public
├── public/
│   └── pdf.worker.min.js              # 由 postinstall 自动生成
├── .env.example                       # 环境变量模板
├── .env                               # 本地实际配置（部署时生成）
├── package.json
├── tsconfig.json
├── next.config.mjs
├── postcss.config.mjs
├── tailwind.config.ts
├── next-env.d.ts
└── src/
    ├── middleware.ts                  # 粗粒度路由保护（未登录跳 /login）
    ├── lib/
    │   ├── prisma.ts                  # PrismaClient 单例
    │   ├── password.ts                # bcrypt 哈希/校验
    │   ├── session.ts                 # 会话创建/销毁/读取
    │   ├── auth.ts                    # requireUser / requireAdmin / isMember
    │   ├── apiResponse.ts             # ok/fail/handle/ApiError/parse
    │   ├── validation.ts              # zod 校验 schema
    │   ├── storage.ts                 # 本地/S3 双驱动：上传、签名、删除、读流
    │   └── client.ts                  # 前端 fetch 封装
    ├── components/
    │   ├── Header.tsx                 # 顶部导航、搜索框、登录态、主题切换
    │   ├── MaterialCard.tsx           # 资料卡片
    │   ├── SearchBar.tsx              # 搜索输入
    │   ├── Reader.tsx                 # 统一阅读器（PDF.js + 图片/文本 + 水印）
    │   ├── Watermark.tsx              # 斜向平铺水印组件
    │   ├── ThemeToggle.tsx            # 夜间模式按钮
    │   ├── AdminNav.tsx               # 后台导航
    │   └── Toast.tsx                  # 轻提示
    └── app/
        ├── layout.tsx                 # 根布局（.Header + 主题初始化）
        ├── globals.css                # Tailwind + 基础样式 + 阅读器禁选样式
        ├── page.tsx                   # 首页
        ├── login/page.tsx             # 登录页
        ├── categories/page.tsx        # 分类页
        ├── search/page.tsx            # 搜索页
        ├── materials/[id]/page.tsx    # 资料详情/阅读器入口
        ├── me/
        │   ├── page.tsx               # 个人中心
        │   ├── favorites/page.tsx     # 我的收藏
        │   └── history/page.tsx       # 浏览历史
        ├── admin/
        │   ├── layout.tsx             # 后台布局（ADMIN 守卫）
        │   ├── page.tsx               # 统计概览
        │   ├── materials/
        │   │   ├── page.tsx           # 资料列表
        │   │   ├── new/page.tsx       # 新增/上传
        │   │   └── [id]/edit/page.tsx # 编辑
        │   ├── taxonomies/page.tsx    # 分类管理
        │   └── users/page.tsx         # 用户管理
        └── api/
            ├── auth/
            │   ├── login/route.ts
            │   ├── logout/route.ts
            │   └── me/route.ts
            ├── files/route.ts         # 本地签名文件流
            ├── materials/
            │   ├── route.ts           # 列表/搜索
            │   └── [id]/
            │       ├── route.ts       # 详情
            │       ├── read/route.ts  # 阅读数据 + 试看控制
            │       └── favorite/route.ts
            ├── me/
            │   ├── favorites/route.ts
            │   └── history/route.ts
            │   └── history/[materialId]/route.ts
            └── admin/
                ├── materials/
                │   ├── route.ts
                │   └── [id]/
                │       ├── route.ts
                │       ├── upload/route.ts
                │       └── purge/route.ts
                ├── taxonomies/
                │   ├── route.ts
                │   └── [id]/route.ts
                ├── users/
                │   ├── route.ts
                │   └── [id]/route.ts
                └── stats/route.ts
```

说明：`[id]`、`[materialId]` 为 Next.js App Router 动态段；每个 `route.ts` 导出对应 HTTP 方法的 handler。
