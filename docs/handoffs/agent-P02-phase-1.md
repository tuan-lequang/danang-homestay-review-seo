# Handoff — Agent P02 (Phase 1: Public SEO Blog `apps/blog`)

## 1. Context
- **Task ID:** `P1-Blog` (Phase 1 — Website Công khai SEO Blog)
- **Branch:** `agent/P02`
- **Base Commit:** `ce27a8c` (`docs(docs): add phase 0 foundation spec and handoff report`)
- **Trạng thái:** `IN_REVIEW` (chờ người dùng duyệt `MERGE_TO_MAIN`)

---

## 2. Đã hoàn thành

### 2.1. Cấu hình nền, Runtime Env & Design System (`apps/blog`)
- `apps/blog/package.json` & `pnpm-lock.yaml`: thêm `@next/env` (`15.5.31`), `sanitize-html` (`2.19.0`), `@types/sanitize-html` (`2.16.2`) và script `"test": "vitest run"`.
- `apps/blog/next.config.ts`: nạp `.env` từ gốc monorepo bằng `loadEnvConfig` (`@next/env`), cấu hình `images.remotePatterns` (`res.cloudinary.com`, `images.unsplash.com`, tùy chọn `NEXT_PUBLIC_MEDIA_HOSTNAME`) và security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
- `apps/blog/src/instrumentation.ts`: hook khởi động Node runtime nạp `.env` từ gốc monorepo khi chạy `next start` (không ghi đè biến đã có sẵn từ Vercel / `apps/blog/.env.local`).
- `apps/blog/src/app/globals.css`, `apps/blog/src/app/layout.tsx`: hệ thống Design Tokens phong cách Editorial / tạp chí du lịch biển Đà Nẵng, font `Lora` + `Be Vietnam Pro` (`vietnamese`) qua `next/font/google`, `.article-prose` khổ đọc `70ch` và `line-height: 1.78`, hỗ trợ cấu hình tùy chọn `NEXT_PUBLIC_GSC_VERIFICATION` và `NEXT_PUBLIC_GA_ID` (`GoogleAnalytics`).
- `apps/blog/src/components/ui/state-blocks.tsx`, `apps/blog/src/app/error.tsx`, `apps/blog/src/app/not-found.tsx`: bảo đảm đủ 4 trạng thái UI (`loading` qua `<Suspense fallback={<PostCardGridSkeleton />}>`, `empty`, `error`, `success`) và trang 404 thân thiện.

### 2.2. Trang chủ `/`, Danh mục `/danh-muc/[slug]` & Bài viết `/bai-viet/[slug]`
- `apps/blog/src/lib/blog-data.ts`: dùng các query public an toàn từ `@danang/db` (`getPublishedPosts`, `getPublishedPostBySlug`, `getRelatedPosts`, `getPublishedPostsForSitemap`, `getAllCategories`, `getAllTags`), khử trùng lặp `getAllCategories` qua `React.cache()`, phân trang bằng over-fetch `limit + 1` (không cần sửa `@danang/db`), giới hạn biên `MAX_PAGINATION_PAGE = 1000`.
- `apps/blog/src/app/page.tsx` & `apps/blog/src/app/danh-muc/[slug]/page.tsx`: dùng chung `PostListSection`, `PostCard`, `Pagination`; điều hướng đầy đủ 4 chuyên mục (`review-khu-vuc`, `theo-nhu-cau`, `gia-re-view-dep`, `cam-nang-review`) và thanh lọc chủ đề `TagFilterBar` gọn 1 hàng cuộn ngang; gắn `robots: { index: false, follow: true }` chống trùng lặp nội dung ở `?page > 1` và `?tag=...`.
- `apps/blog/src/app/bai-viet/[slug]/page.tsx`: ISR `revalidate = 3600`, đúng 1 thẻ `<h1>`, chỉ hiển thị `post.author.name` (không lộ `email`/`password_hash`), ảnh cover `next/image` đặt `priority` + khung `aspect-[16/9]`, Mục lục tự động (mobile `<details>` + desktop sticky sidebar) và khối tối đa 3 bài viết `PUBLISHED` liên quan (`RelatedPosts`).

### 2.3. HTML Sanitizer, Technical SEO, Redirects & Webhook `/api/revalidate`
- `apps/blog/src/lib/html-sanitizer.ts`: whitelist chính xác 12 thẻ Tiptap (`p, br, h2, h3, strong, em, ul, ol, li, blockquote, a[href,target,rel], img[src,alt]`), chặn tuyệt đối `script`/`style`/`iframe`/`svg`/`h1`, thuộc tính `on*` và URI `javascript:`/`data:`; lọc `rel` theo allowlist (`noopener`, `noreferrer`, `nofollow`, `sponsored`, `ugc`) và gộp `noopener noreferrer` khi `target="_blank"` để bảo toàn link affiliate `nofollow sponsored`; tự động gắn `id` neo tiếng Việt và sinh Mục lục từ `<h2>`/`<h3>`.
- `apps/blog/src/lib/seo.ts`, `apps/blog/src/components/seo/json-ld.tsx`: `generateMetadata` + Open Graph (`article`) + Twitter Card + Canonical (`buildCanonicalPostUrl` từ `@danang/shared`), JSON-LD `Article` và `BreadcrumbList` có escape `</script>`.
- `apps/blog/src/app/sitemap.ts` (`force-dynamic`) & `apps/blog/src/app/robots.ts`.
- `apps/blog/src/lib/redirects.ts` & `apps/blog/src/app/[...slug]/page.tsx`: tra bảng `redirects` (`findRedirectByPath`), chặn Open Redirect và vòng lặp, chuyển hướng vĩnh viễn qua `permanentRedirect()` khi route miss (không đặt `permanentRedirect`/`notFound` trong `try/catch`).
- `apps/blog/src/app/api/revalidate/route.ts` & `apps/blog/src/lib/revalidate.ts`: xác thực header `x-revalidate-secret` bằng `crypto.timingSafeEqual` trên digest SHA-256, validate body bằng `revalidatePayloadSchema` và thực hiện `revalidatePath` cho `/`, `/bai-viet/${slug}`, `/bai-viet/${oldSlug}`, `/danh-muc/${categorySlug}` và `/sitemap.xml`.

### 2.4. Kiểm thử Vitest
- `apps/blog/vitest.config.ts`
- `apps/blog/src/lib/__tests__/html-sanitizer.test.ts` (6 tests)
- `apps/blog/src/app/api/revalidate/__tests__/route.test.ts` (7 tests)
- `apps/blog/src/lib/__tests__/seo-and-redirects.test.ts` (10 tests)

---

## 3. Kết quả `/review`, kiểm tra thực tế & `/pre-merge`

### 3.1. Vấn đề phát hiện khi kiểm tra thực tế & review (đã sửa triệt để trước commit)
- **Blocker #1 (phát hiện qua live `next start`):** `next start` không thực thi lại `next.config.ts` nên không nạp `DATABASE_URL`/`REVALIDATE_SECRET` từ `.env` gốc monorepo. Đã khắc phục bằng `apps/blog/src/instrumentation.ts`.
- **Blocker #2 (phát hiện qua live smoke check):** Các file `loading.tsx` cấp route trong Next.js 15 khiến response stream sớm HTTP `200` trước khi `notFound()`/`permanentRedirect()` chạy (gây soft-404). Đã gỡ 3 file `loading.tsx` cấp route và chuyển skeleton vào `<Suspense>` bên trong `page.tsx` sau bước kiểm tra tồn tại bản ghi; xác minh trực tiếp các route thiếu đều trả đúng HTTP `404`.
- **Warning #1 (`html-sanitizer.ts`):** `decodeHtmlEntities` chưa chặn dải `codePoint > 0x10FFFF` trước khi gọi `String.fromCodePoint`. Đã bổ sung kiểm tra biên và unit test hồi quy.
- **Warning #2 (`blog-data.ts`):** Khử trùng lặp query `getAllCategories` giữa `RootLayout` và page qua `React.cache()`, đồng thời chặn `page > 1000` để tránh `OFFSET` lớn trên Neon Free.
- **Nit (`state-blocks.tsx`):** Gỡ bỏ `ArticleDetailSkeleton` không còn sử dụng.
- **Verdict sau khi sửa:** `APPROVE` (0 Blocker, 0 Warning tồn đọng).

### 3.2. Kết quả chạy lệnh kiểm tra thực tế
| Lệnh / Kiểm tra | Exit code | Chi tiết |
| :--- | :---: | :--- |
| `pnpm run typecheck` | `0` | Pass 4/4 workspace (`@danang/shared`, `@danang/db`, `@danang/blog`, `@danang/cms`) |
| `pnpm run lint` | `0` | Pass 4/4 workspace (0 lỗi, 0 cảnh báo) |
| `pnpm run test` | `0` | **46/46 tests passed** (`@danang/shared`: 18; `@danang/db`: 5; `@danang/blog`: 23) |
| `pnpm run build` | `0` | Build thành công 4/4 workspace (`@danang/blog`: 177 B page JS / 111 kB First Load JS) |
| Live production smoke check (`next start` kết nối DB thật) | `0` | **12/12 PASS**: `/robots.txt` (200), `/sitemap.xml` (200, 6 bài seed), `/` (200, 1 `<h1>`, security headers), `/?page=2` & `/?tag=my-khe` (`noindex,follow`), `/danh-muc/review-khu-vuc` (200), `/bai-viet/...` (200, 1 `<h1>`, ToC + Related + JSON-LD), 3 route 404 trả đúng HTTP `404`, `POST /api/revalidate` (`401`/`400`/`200`) |
| `python .agent/skills/security-audit/scripts/scan_secrets.py` | `0` | Không phát hiện secret hoặc file `.env` bị track trong Git |

### 3.3. Phần chưa kiểm thử trực tiếp trên trình duyệt thật
- Chưa test live trường hợp bản ghi `redirects` trên DB thật (chỉ kiểm chứng bằng unit test mock `findRedirectByPath` và luồng 404 thực tế) vì không ghi/sửa dữ liệu DB trong phạm vi `agent/P02`.
- Chưa kiểm tra trực quan bằng trình duyệt thật ở breakpoint Mobile `375px` và Desktop `>= 1280px` (đề xuất người dùng mở `pnpm run dev:blog` kiểm tra nhanh trước khi merge).

---

## 4. Rủi ro / Việc còn dở (Blockers)
- **0 Blocker kỹ thuật** để duyệt `MERGE_TO_MAIN`.
- Lưu ý đồng bộ merge: nhánh `agent/P02` có cập nhật `pnpm-lock.yaml` (đã được duyệt cho `@next/env`, `sanitize-html`, `@types/sanitize-html`). Khi merge song song với `agent/P03`, chạy lại `pnpm install` sau khi gộp `package.json` để làm mới lockfile sạch nếu phát sinh conflict ở `pnpm-lock.yaml`.

---

## 5. Cross-Branch Requests (không tự sửa chéo)
- **`agent/P01` (Core / Root config):**
  - Bổ sung 2 biến môi trường tùy chọn cho Marketing vào `.env.example` ở thư mục gốc:
    - `NEXT_PUBLIC_GSC_VERIFICATION=""`
    - `NEXT_PUBLIC_GA_ID=""`
  - (Tùy chọn Pha 2, không chặn Pha 1): cân nhắc thêm `countPublishedPosts` vào `@danang/db` nếu sau này cần phân trang hiển thị tổng số trang.
- **`agent/P03` (Admin CMS):**
  - Khi xuất bản/cập nhật/đổi slug/xóa bài `PUBLISHED`, gọi `POST {BLOG_URL}/api/revalidate` với header `x-revalidate-secret` và body `{ slug, oldSlug?, categorySlug? }` theo `revalidatePayloadSchema`.
  - Các link affiliate xuất từ Tiptap nên dùng `target="_blank"` kèm `rel="nofollow sponsored"`; `apps/blog` sẽ giữ nguyên và tự động gộp thêm `noopener noreferrer`.

---

## 6. Next Action
1. Người dùng review nhánh `agent/P02` và (tùy chọn) kiểm tra giao diện thực tế bằng lệnh:
   ```powershell
   pnpm run dev:blog
   ```
2. Duyệt `MERGE_TO_MAIN` cho `agent/P02` khi đã sẵn sàng gộp Pha 1 của Public SEO Blog.
3. Sau khi `agent/P03` hoàn tất CMS, chạy kiểm thử tích hợp end-to-end luồng xuất bản bài viết → đổi slug tạo redirect → webhook `POST /api/revalidate` làm mới cache Blog.
