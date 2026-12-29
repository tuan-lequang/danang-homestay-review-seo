# Handoff — Agent P01 (Phase 0: Core Foundation, DB & Shared)

## 1. Context
- **Task ID:** `P0-01` → `P0-04` (Phase 0 Foundation)
- **Branch:** `agent/P01`
- **Base Commit:** `106839a` (`chore(agent): bootstrap rules, skills, workflows, keywords and gitignore`)
- **Trạng thái:** `IN_REVIEW` (chờ người dùng duyệt `MERGE_TO_MAIN` trước khi tách/đồng bộ `agent/P02` và `agent/P03`)

---

## 2. Đã hoàn thành

### 2.1. Monorepo & App Skeletons (`P0-01`)
- Khởi tạo pnpm workspaces (`pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `.env.example`) với các lệnh gốc: `lint`, `typecheck`, `test`, `build`, `db:generate`, `db:migrate`, `db:check`, `db:seed`.
- Tạo khung skeleton Next.js 15 App Router + Tailwind CSS v4 tối thiểu cho `apps/blog` (`@danang/blog`, port `3000`) và `apps/cms` (`@danang/cms`, port `3001`), kết nối sẵn workspace `@danang/shared` và `@danang/db`.

### 2.2. Gói `@danang/shared` (`P0-02`)
- `packages/shared/src/constants/enums.ts`: định nghĩa `USER_ROLES`, `POST_STATUSES`, chuẩn đường dẫn bài viết công khai `/bai-viet/{slug}` (`POST_URL_PREFIX`, `buildPostPath`, `buildCanonicalPostUrl`), giới hạn SEO & media (JPEG/PNG/WebP ≤ 5MB).
- `packages/shared/src/seo/slugify.ts`: `slugifyVietnamese` (`slugify`), `isValidSlug`, `normalizeTargetKeyword`.
- `packages/shared/src/seo/meta.ts`: `evaluateSeoMeta` (kiểm tra độ dài khuyến nghị `meta_title` 50–60, `meta_description` 140–160 và sự xuất hiện từ khóa mục tiêu).
- `packages/shared/src/seo/related-posts.ts`: `selectRelatedPosts` (thuật toán thuần chọn tối đa 3 bài `PUBLISHED` ưu tiên cùng danh mục `+2`, mỗi tag trùng `+1`, bù bài mới nhất).
- `packages/shared/src/schemas/post.ts`, `media.ts`, `revalidate.ts`: tách riêng `draftPostSchema` (chỉ bắt buộc `title`), `publishedPostSchema` (đủ trường SEO/cover/nội dung thực/category), `archivedPostSchema`, `mediaUploadSchema` và `revalidatePayloadSchema`.
- Unit tests Vitest: `slugify.test.ts` (15 từ khóa trong `docs/specs/keywords.md`), `post-schema.test.ts`, `related-posts.test.ts`.

### 2.3. Gói `@danang/db` (`P0-03` & `P0-04`)
- Schema Drizzle PostgreSQL (`pg` / `drizzle-orm/node-postgres`) gồm 7 bảng + 2 enum (`users`, `categories`, `tags`, `posts`, `post_tags`, `media`, `redirects`) cùng đầy đủ khóa ngoại và index trong `packages/db/src/schema/*` (B-tree index `posts_target_keyword_idx` phục vụ cảnh báo mềm trùng từ khóa, không đặt UNIQUE cứng).
- Migration khởi tạo `packages/db/drizzle/0000_init.sql` (kèm `meta/*`), rollback `packages/db/drizzle/rollback/0000_init.down.sql` và runner `packages/db/src/migrate.ts`.
- Kết nối & bảo mật: `packages/db/src/client.ts` (TLS verify mặc định cho Neon), `packages/db/src/password.ts` (`crypto.scryptSync` + `timingSafeEqual`, kiểm tra chặt độ dài và định dạng hex).
- Query helpers: `getRelatedPosts`, `getPublishedPosts`, `getPublishedPostBySlug`, `getPublishedPostsForSitemap`, `findDuplicateTargetKeyword`, `updatePostSlugWithRedirect` (transaction đổi slug kèm tự sinh redirect 301 `/bai-viet/{oldSlug}` → `/bai-viet/{newSlug}` và gộp chuỗi redirect), `findRedirectByPath`, `getAllCategories`, `getAllTags`.
- Seed idempotent `packages/db/src/seed.ts` + fixture `packages/db/src/seed-data.ts`: 1 tài khoản `ADMIN` (đọc từ `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME`), 4 danh mục, 19 tags và 6 bài `PUBLISHED` (#1, #2, #4, #7, #10, #11), kèm unit test `seed-data.test.ts`.
- Đặc tả kỹ thuật Pha 0: `docs/specs/2026-12-29-phase-0-foundation.md`.

---

## 3. Kết quả `/review` & `/pre-merge`

### 3.1. Kết quả rà soát code & bảo mật (`/review`)
- **Blocker đã phát hiện & sửa xong trước commit:**
  - `packages/db/src/password.ts`: `verifyPassword` cũ không kiểm tra định dạng/độ dài hex của `expectedHex` (tránh tình huống `Buffer.from(..., 'hex')` trả về 0 byte làm `timingSafeEqual` trả `true`). Đã sửa kiểm tra nghiêm ngặt độ dài salt/hash hex và bổ sung unit test hồi quy.
- **Warning đã xử lý:**
  - `packages/db/src/client.ts`: gỡ `rejectUnauthorized: false`, giữ xác thực TLS mặc định cho Neon.
  - `packages/db/src/seed.ts`, `migrate.ts`, `drizzle.config.ts`: nạp `.env` từ thư mục gốc monorepo trước khi fallback thư mục con.
  - `packages/db/src/queries/posts.ts`: kiểm tra `isValidSlug` trước khi đổi slug/tạo redirect, chuẩn hóa `limit`/`offset` và sắp xếp `published_at DESC NULLS LAST`.
- **Verdict sau khi sửa:** `APPROVE` (0 Blocker).

### 3.2. Kết quả chạy lệnh kiểm tra thực tế
| Lệnh | Exit code | Chi tiết |
| :--- | :---: | :--- |
| `pnpm run typecheck` | `0` | Pass 4/4 workspace (`@danang/shared`, `@danang/db`, `@danang/blog`, `@danang/cms`) |
| `pnpm run lint` | `0` | Pass 4/4 workspace (0 lỗi, 0 cảnh báo) |
| `pnpm run test` | `0` | **23/23 tests passed** (`@danang/shared`: 18/18; `@danang/db`: 5/5) |
| `pnpm --filter @danang/db db:check` | `0` | `Everything's fine` |
| `pnpm run build` | `0` | Build thành công cả 2 packages và 2 Next.js apps |
| `python .agent/skills/security-audit/scripts/scan_secrets.py` | `0` | Không phát hiện secret hoặc file `.env` bị track trong Git |

### 3.3. Phần chưa thể kiểm thử
- `pnpm run db:migrate` và `pnpm run db:seed` chưa chạy thực tế trên PostgreSQL/Neon vì môi trường hiện tại chưa cấu hình file `.env` với `DATABASE_URL` và `SEED_ADMIN_*` thật.

---

## 4. Rủi ro / Việc còn dở (Blockers)
- **0 Blocker kỹ thuật** để merge Pha 0 về `main`.
- **Hạng mục cần chạy sau khi cấp biến môi trường DB:** tạo `.env` từ `.env.example` (điền `DATABASE_URL` Neon/PostgreSQL và `SEED_ADMIN_*`), chạy `pnpm run db:migrate` và `pnpm run db:seed` để kiểm chứng trực tiếp trên DB thật trước khi `P02`/`P03` chạy e2e.

---

## 5. Cross-Branch Requests (Contract bàn giao cho Pha 1)
- **`agent/P02` (`apps/blog/**`):**
  - Dùng route bài viết chi tiết tại `/bai-viet/[slug]` (khớp `POST_URL_PREFIX` và `buildPostPath` từ `@danang/shared`).
  - Dùng các query public an toàn từ `@danang/db`: `getPublishedPosts`, `getPublishedPostBySlug`, `getRelatedPosts`, `getPublishedPostsForSitemap`, `findRedirectByPath`, `getAllCategories`, `getAllTags`.
  - Sanitize HTML `post.content` trước khi render và xác thực webhook `POST /api/revalidate` bằng `revalidatePayloadSchema` + `crypto.timingSafeEqual` cho header `x-revalidate-secret`.
- **`agent/P03` (`apps/cms/**`):**
  - Dùng `draftPostSchema`, `publishedPostSchema`, `archivedPostSchema`, `mediaUploadSchema`, `evaluateSeoMeta`, `slugifyVietnamese` từ `@danang/shared`.
  - Dùng `hashPassword` / `verifyPassword`, `findDuplicateTargetKeyword` (cảnh báo mềm trùng từ khóa), `updatePostSlugWithRedirect` (đổi slug tạo redirect 301) từ `@danang/db`.
  - Mọi thao tác Xuất bản / Cập nhật bài `PUBLISHED` / Gỡ / Xóa bài phải gọi `POST {BLOG_URL}/api/revalidate` theo `revalidatePayloadSchema`.
- **Phạm vi sau khi merge Pha 0:** `agent/P01` khóa không chỉnh sửa `apps/blog/**` và `apps/cms/**` trong suốt Pha 1.

---

## 6. Next Action
1. Người dùng duyệt PR/nhánh `agent/P01` và merge về `main` (`READY_FOR_MERGE_REVIEW`).
2. Tạo file `.env` từ `.env.example` rồi kiểm chứng thực tế với DB Neon/PostgreSQL:
   ```powershell
   pnpm run db:migrate
   pnpm run db:seed
   ```
3. Đồng bộ `main` sang `agent/P02` và `agent/P03` để bắt đầu triển khai song song Pha 1 (`apps/blog` và `apps/cms`).
