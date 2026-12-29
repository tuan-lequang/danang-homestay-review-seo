# Phase 0 Foundation Spec — Da Nang Homestay Review

- **Nhánh phụ trách:** `agent/P01` (Core, DB & Shared)
- **Ngày chốt:** 2026-12-29
- **Trạng thái:** Đã duyệt kế hoạch & triển khai Pha 0

---

## 1. Kiến trúc Monorepo (`pnpm workspaces`)

| Workspace | Tên package | Vai trò | Dev Port | Chủ sở hữu Pha 1 |
| :--- | :--- | :--- | :---: | :--- |
| `packages/shared` | `@danang/shared` | `slugify` tiếng Việt, SEO checker, Zod schemas (`DRAFT`/`PUBLISHED`/`ARCHIVED`, media, revalidate), thuật toán thuần `selectRelatedPosts`, hằng số & URL contract | — | `agent/P01` |
| `packages/db` | `@danang/db` | Drizzle ORM PostgreSQL (`pg` / `drizzle-orm/node-postgres`), schema 7 bảng, migrations + rollback, query helpers, password scrypt helper, script seed | — | `agent/P01` |
| `apps/blog` | `@danang/blog` | Public SEO Blog (Next.js App Router, Tailwind CSS) — Pha 0 chỉ tạo skeleton tối thiểu | `3000` | `agent/P02` |
| `apps/cms` | `@danang/cms` | Admin CMS (Next.js App Router, Tailwind CSS) — Pha 0 chỉ tạo skeleton tối thiểu | `3001` | `agent/P03` |

### Hợp đồng đường dẫn & đồng bộ (P01 → P02 & P03)
- **Đường dẫn bài viết công khai chuẩn:** `/bai-viet/{slug}` (đồng nhất qua `POST_URL_PREFIX`, `buildPostPath(slug)`, `buildCanonicalPostUrl(siteUrl, slug)` trong `@danang/shared`).
- **Chuyển hướng 301 khi đổi slug:** `updatePostSlugWithRedirect` trong `@danang/db` chạy trong một PostgreSQL transaction; nếu bài viết đang `PUBLISHED` hoặc đã từng xuất bản (`published_at IS NOT NULL`), tự động ghi bản ghi `301` vào bảng `redirects` từ `/bai-viet/{oldSlug}` sang `/bai-viet/{newSlug}` và gộp chuỗi chuyển hướng (collapse redirect chain).
- **Cảnh báo trùng từ khóa mục tiêu (Keyword Cannibalization):** Kiểm tra mềm ở tầng ứng dụng qua `findDuplicateTargetKeyword(db, targetKeyword, excludePostId?)` sử dụng B-tree index `posts_target_keyword_idx` (không chặn cứng ở DB).
- **Webhook Revalidate (CMS → Blog):** `POST {BLOG_URL}/api/revalidate` với header `x-revalidate-secret` (so sánh hằng thời gian bằng `crypto.timingSafeEqual`) và body theo `revalidatePayloadSchema` (`{ slug, oldSlug?, categorySlug? }`).

---

## 2. Sơ đồ Cơ sở dữ liệu (PostgreSQL + Drizzle ORM)

### Enums
- `user_role`: `'ADMIN' | 'EDITOR'`
- `post_status`: `'DRAFT' | 'PUBLISHED' | 'ARCHIVED'`

### Danh sách 7 bảng, khóa ngoại & index

| Bảng | Khóa chính | Khóa ngoại (`ON DELETE`) | Index bắt buộc |
| :--- | :--- | :--- | :--- |
| `users` | `id` (uuid) | — | `users_email_uidx` (`UNIQUE (email)`) |
| `categories` | `id` (uuid) | — | `categories_slug_uidx` (`UNIQUE (slug)`) |
| `tags` | `id` (uuid) | — | `tags_slug_uidx` (`UNIQUE (slug)`) |
| `posts` | `id` (uuid) | `author_id` → `users.id` (`RESTRICT`), `category_id` → `categories.id` (`SET NULL`) | `posts_slug_uidx` (`UNIQUE (slug)`), `posts_status_published_at_idx` (`(status, published_at DESC)`), `posts_category_id_idx` (`(category_id)`), `posts_author_id_idx` (`(author_id)`), `posts_target_keyword_idx` (`(target_keyword)`) |
| `post_tags` | `(post_id, tag_id)` | `post_id` → `posts.id` (`CASCADE`), `tag_id` → `tags.id` (`CASCADE`) | `post_tags_pk` (`(post_id, tag_id)`), `post_tags_tag_id_idx` (`(tag_id, post_id)`) |
| `media` | `id` (uuid) | `uploaded_by` → `users.id` (`SET NULL`) | `media_storage_key_uidx` (`UNIQUE (storage_key)`), `media_uploaded_by_idx` (`(uploaded_by)`), `media_created_at_idx` (`(created_at DESC)`) |
| `redirects` | `id` (uuid) | `post_id` → `posts.id` (`SET NULL`) | `redirects_from_path_uidx` (`UNIQUE (from_path)`), `redirects_post_id_idx` (`(post_id)`) |

### Migration & Kế hoạch Rollback
- **Migration khởi tạo:** `packages/db/drizzle/0000_init.sql` (sinh bằng `pnpm --filter @danang/db db:generate -- --name init`, kiểm tra toàn vẹn bằng `pnpm --filter @danang/db db:check`).
- **Rollback khởi tạo:** `packages/db/drizzle/rollback/0000_init.down.sql` (xóa bảng theo thứ tự ngược khóa ngoại, chỉ áp dụng cho môi trường mới chưa có dữ liệu sản xuất).
- **Quy chuẩn migration tương lai:** Khi thay đổi bảng đã có dữ liệu, bắt buộc đi theo lộ trình 3 bước: thêm cột nullable → backfill dữ liệu → thêm ràng buộc `NOT NULL`.

---

## 3. Thuật toán 3 bài viết liên quan (`selectRelatedPosts` / `getRelatedPosts`)
- Chỉ lấy các bài có `status = 'PUBLISHED'` và `id != currentPost.id`.
- Điểm liên quan: `score = (sameCategory ? 2 : 0) + sharedTagCount`.
- Thứ tự xếp hạng:
  1. Có liên quan (`sameCategory > 0 || sharedTagCount > 0`) trước nhóm bù (`fallback`).
  2. `score DESC`
  3. `sameCategory DESC`
  4. `sharedTagCount DESC`
  5. `publishedAt DESC` (tự động bù bằng bài `PUBLISHED` mới nhất nếu chưa đủ 3).
  6. `id ASC` (ổn định thứ tự khi đồng hạng).
- Giới hạn mặc định: tối đa **3** bài viết.

---

## 4. Dữ liệu Seed Pha 0 (`packages/db/src/seed.ts`)
- Chạy idempotent (`pnpm run db:seed`).
- **1 tài khoản `ADMIN`:** đọc từ biến môi trường `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` (khai báo mẫu giả ở `.env.example`, không hardcode mật khẩu trong code), băm bằng `crypto.scryptSync` + salt ngẫu nhiên.
- **4 danh mục:** `review-khu-vuc`, `theo-nhu-cau`, `gia-re-view-dep`, `cam-nang-review`.
- **19 tags:** khớp toàn bộ danh sách tại `docs/specs/keywords.md`.
- **6 bài viết `PUBLISHED`:** #1, #2, #4, #7, #10, #11 trải đều 4 danh mục; mỗi bài đạt chuẩn `publishedPostSchema`, HTML có `h2`/`h3` (không chứa `h1`), `meta_title` trong 50–60 ký tự, `meta_description` trong 140–160 ký tự và `canonical_url` theo dạng `/bai-viet/{slug}`.

---

## 5. Lệnh kiểm tra chuẩn

```powershell
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
pnpm --filter @danang/db db:check
python .agent/skills/security-audit/scripts/scan_secrets.py
```
