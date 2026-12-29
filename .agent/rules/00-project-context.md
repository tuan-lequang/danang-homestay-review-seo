---
description: Bối cảnh dự án Da Nang Homestay Review, tech stack và lệnh kiểm tra chuẩn.
---

# Project Context — Da Nang Homestay Review (SEO Blog + Admin CMS)

- **Mục tiêu cốt lõi:** Xây dựng hệ thống gồm 2 web độc lập dùng chung 1 cơ sở dữ liệu:
  1. `apps/blog`: Website review homestay Đà Nẵng tối ưu SEO On-page & Technical SEO cho 15 từ khóa mục tiêu (Organic Traffic).
  2. `apps/cms`: Trang quản trị nội dung có đăng nhập, phân quyền, trình soạn thảo, upload ảnh và cấu hình SEO (Meta Title, Meta Description, Slug, Target Keyword).
- **Cấu trúc Monorepo (pnpm workspaces):**
  - `apps/blog/` — Public SEO Blog (Next.js App Router, SSR/ISR, không chứa logic quản trị).
  - `apps/cms/` — Admin CMS (Next.js App Router, Auth + RBAC, Tiptap Editor, Upload ảnh).
  - `packages/db/` — Schema PostgreSQL (Drizzle ORM), migrations, seed dữ liệu, query helpers.
  - `packages/shared/` — Zod validation schemas, SEO helper (slugify tiếng Việt, kiểm tra độ dài meta), hằng số và types dùng chung.
- **Tech stack:** TypeScript, Next.js (App Router), Tailwind CSS, PostgreSQL (Neon), Drizzle ORM, Tiptap, Cloudinary/R2, Vitest, Playwright.
- **Lệnh kiểm tra chuẩn (chạy tại thư mục gốc):**
  - Install: `pnpm install`
  - Typecheck & Lint: `pnpm run typecheck && pnpm run lint`
  - Unit Test: `pnpm run test`
  - Build toàn bộ: `pnpm run build`
  - Kiểm tra DB migration: `pnpm --filter @danang/db db:check`
- **Hợp đồng liên kết 2 web:**
  - Khi `apps/cms` xuất bản/cập nhật/xóa bài viết, bắt buộc gọi `POST {BLOG_URL}/api/revalidate` với header `x-revalidate-secret` để làm mới cache trang công khai và `sitemap.xml`.
  - Mọi HTML sinh từ trình soạn thảo CMS phải được sanitize trước khi render ở `apps/blog`.
- **Ngôn ngữ & Môi trường:** Trao đổi tiếng Việt; code, schema, commit, branch dùng tiếng Anh kỹ thuật. Ưu tiên script Node.js / Python / PowerShell tương thích Windows.
