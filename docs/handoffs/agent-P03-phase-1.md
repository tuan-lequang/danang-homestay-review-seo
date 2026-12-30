# Handoff — Agent P03 (Phase 1: Admin CMS `apps/cms`)

## 1. Context
- **Task ID:** `P1-CMS` (Phase 1 — Admin CMS)
- **Branch:** `agent/P03`
- **Base Commit:** `ce27a8c` (`docs(docs): add phase 0 foundation spec and handoff report`)
- **Trạng thái:** `IN_REVIEW` (chờ người dùng kiểm tra đăng nhập thật trên local/staging và duyệt `MERGE_TO_MAIN`)

---

## 2. Đã hoàn thành

### 2.1. Cấu hình nền, Monorepo `.env` & Design Tokens
- `apps/cms/package.json` (+ `pnpm-lock.yaml`): bổ sung dependencies (`@next/env`, `drizzle-orm`, `zod`, `cloudinary`, `lucide-react`, `@tiptap/*`) và script `"test": "vitest run"`.
- `apps/cms/next.config.ts`: nạp `.env` từ thư mục gốc monorepo qua `loadEnvConfig(..., forceReload = true)` để vượt qua cờ `__NEXT_PROCESSED_ENV` của Next.js; cấu hình `transpilePackages`, `serverExternalPackages`, `images: { unoptimized: true }` và security headers (`X-Robots-Tag: noindex, nofollow, noarchive`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
- `apps/cms/vitest.config.ts`: cấu hình Vitest resolve trực tiếp `@/*`, `@danang/shared`, `@danang/db`.
- `apps/cms/src/app/globals.css` & `layout.tsx`: bộ Design Tokens phong cách tạp chí biển Đà Nẵng, font stack tiếng Việt tương thích build offline, và style `.cms-prose` cho Tiptap.

### 2.2. Xác thực (Auth), Phiên Cookie & Phân quyền Server-side (`ADMIN` / `EDITOR`)
- `apps/cms/src/lib/auth/session.ts` & `edge-session.ts`: cookie `danang_cms_session` ký `HMAC-SHA256` bằng `AUTH_SECRET` (tối thiểu 32 ký tự, fail-closed), cờ `HttpOnly`, `SameSite=Lax`, `Secure` (production); mã `pv` gắn với `passwordHash` tự thu hồi phiên cũ khi đổi mật khẩu; lọc `next` chống Open Redirect.
- `apps/cms/src/lib/auth/guards.ts`, `rate-limit.ts` & `src/middleware.ts`: bảo vệ toàn bộ route UI và API `/api/**` ở server (kiểm tra sống `users.isActive`, `users.role`, `pv` từ PostgreSQL); tách quyền rõ `ADMIN` (quản lý user `/users`, đặt lại mật khẩu, xóa vĩnh viễn bài viết, quản lý danh mục/tag, xóa media) và `EDITOR` (tạo/sửa/xuất bản/lưu trữ bài, upload ảnh, tạo nhanh tag, tự đổi mật khẩu tại `/account`).
- APIs: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/account/password`, `/api/users`, `/api/users/[id]`.

### 2.3. Quản lý Bài viết, Danh mục/Tag & Chia sẻ nhanh sang Blog
- `apps/cms/src/lib/services/posts.ts` & `taxonomies.ts`: CRUD trực tiếp qua `getDb()` và bảng Drizzle từ `@danang/db` (luôn lấy `authorId` từ session, tự sinh unique slug cho bản nháp `DRAFT` bỏ trống slug).
- `apps/cms/src/components/posts/PostsTableClient.tsx` & `PostForm.tsx`: danh sách bài viết có tìm kiếm, lọc trạng thái (`DRAFT`/`PUBLISHED`/`ARCHIVED`) & danh mục, phân trang, responsive desktop + mobile; form soạn thảo chọn 1 Danh mục, nhiều Tags và tạo nhanh Tag mới tại chỗ; bài `PUBLISHED` hiển thị nút **"Xem bài trên Blog"** (`{BLOG_URL}/bai-viet/{slug}` mở tab mới) và **"Copy link"**.
- `apps/cms/src/components/taxonomies/TaxonomiesClient.tsx` (`/taxonomies`): quản lý CRUD Danh mục & Tags gọn nhẹ.

### 2.4. Trình soạn thảo Tiptap, Upload ảnh Cloudinary & Thư viện Media
- `apps/cms/src/components/editor/TiptapEditor.tsx`: hỗ trợ `H2`/`H3` (khóa `H1`), in đậm/nghiêng, danh sách gạch đầu dòng/đánh số, `Blockquote`, `Link` (hỗ trợ link nội bộ `/bai-viet/...`, mở tab mới và tùy chọn `rel="nofollow sponsored"` cho link booking/affiliate, chặn `javascript:`), chèn ảnh inline.
- `apps/cms/src/lib/media/validation.ts`, `cloudinary.ts`, `services/media.ts` & `/api/media/**`: xác thực đăng nhập, kiểm tra MIME + binary magic bytes (`JPEG`/`PNG`/`WebP`), giới hạn `<= 5MB`, chặn tuyệt đối SVG (kể cả file giả mạo MIME/đuôi `.jpg`), bắt buộc `alt` dựa trên `mediaUploadSchema`; stream trực tiếp lên Cloudinary (`upload_stream`, không ghi đĩa local) và lưu bảng `media`.
- `apps/cms/src/components/media/MediaPickerModal.tsx` & `MediaLibraryClient.tsx` (`/media`): khu vực **Ảnh bìa (Cover / OG Image)** tách riêng, dùng chung hộp thoại chọn lại ảnh đã upload trong bảng `media`.

### 2.5. Khung cấu hình SEO, Redirect 301 & Webhook Revalidate
- `apps/cms/src/components/posts/SeoPanel.tsx`: tự sinh `slug` (`slugifyVietnamese`) + chỉnh tay; validate tách biệt theo `draftPostSchema` / `publishedPostSchema` / `archivedPostSchema`; đánh giá realtime qua `evaluateSeoMeta` (`50–60`, `140–160`); kiểm tra trùng `target_keyword` qua `/api/posts/check-keyword` (`findDuplicateTargetKeyword`, cảnh báo mềm); **Google SERP Preview** hiển thị `/bai-viet/{slug}`.
- `apps/cms/src/lib/revalidate.ts` & `/api/posts/[id]/revalidate`: tự động gọi `updatePostSlugWithRedirect` khi đổi slug bài đã từng xuất bản (`published_at !== null`); tự gọi `POST {BLOG_URL}/api/revalidate` kèm `x-revalidate-secret` theo `revalidatePayloadSchema` khi Xuất bản / Cập nhật bài `PUBLISHED` / Lưu trữ / Xóa bài từng xuất bản; khi webhook lỗi tạm thời chỉ ghi log an toàn (che secret) và báo cảnh báo nhẹ kèm nút thử đồng bộ lại, **không rollback DB**.

---

## 3. Kết quả `/review`, Kiểm tra UI & `/pre-merge`

### 3.1. Kết quả rà soát code & bảo mật (`code-review` + `security-audit`)
- **Blocker đã phát hiện qua kiểm tra server thực tế & sửa xong trước commit:**
  - `apps/cms/next.config.ts`: `loadEnvConfig(monorepoRoot)` không truyền `forceReload = true` bị `@next/env` bỏ qua âm thầm do cờ `__NEXT_PROCESSED_ENV`, làm `next start` trả `500` thiếu `DATABASE_URL`. Đã sửa sang `loadEnvConfig(monorepoRoot, ..., console, true)` và xác nhận lại thực tế (`- Environments: .env`, `POST /api/auth/login` trả `401` kết nối sống tới DB).
- **Warning / Nit đã xử lý:**
  - `apps/cms/src/components/posts/PostsTableClient.tsx`: thay `isInitialDefault` bằng `didMountRef` để sửa lỗi không tải lại dữ liệu khi quay về trang 1 ở trạng thái không lọc.
  - `apps/cms/src/app/api/media/upload/route.ts`: siết điều kiện hiển thị lỗi Cloudinary để không rò rỉ chuỗi lỗi SDK nội bộ về client.
  - `apps/cms/src/lib/auth/edge-session.ts` & `auth-rbac.test.ts`: tách hàm xác minh Edge Web Crypto và bổ sung unit test tương thích chữ ký HMAC giữa `node:crypto` và `crypto.subtle`.
  - `apps/cms/src/components/auth/LoginForm.tsx` & `MediaPickerModal.tsx`: cân đối dòng phụ đề (`text-balance`), tăng vùng chạm nút ẩn/hiện mật khẩu lên `40×40px` cho mobile và hỗ trợ phím `Escape` đóng modal chọn ảnh.
- **Đối chiếu 4 điểm nóng `security-audit`:** `PASS` cả 4/4 (Auth/RBAC, Chống XSS phía CMS, Upload validation/Cloudinary, Webhook/Secret hygiene).
- **Verdict sau khi sửa:** `APPROVE` (0 Blocker).

### 3.2. Kết quả kiểm tra tự động & trình duyệt thực tế
| Lệnh / Kiểm tra | Exit code | Chi tiết |
| :--- | :---: | :--- |
| `pnpm run typecheck` | `0` | Pass 4/4 workspace |
| `pnpm run lint` | `0` | Pass 4/4 workspace (0 lỗi, 0 cảnh báo) |
| `pnpm run test` | `0` | **41/41 tests passed** (`@danang/shared`: 18; `@danang/db`: 5; `@danang/cms`: **18**) |
| `pnpm run build` | `0` | Build thành công 4/4 workspace (`apps/cms`: `- Environments: .env`, 24 route + Middleware 34.6 kB) |
| `python .agent/skills/security-audit/scripts/scan_secrets.py` | `0` | Không phát hiện secret hoặc file `.env` bị track trong Git |
| Browser check `http://localhost:3001` (Desktop `1280×800` & Mobile `375×812`) | `PASS` | `/` → `/login`; `/posts`, `/users` → `/login?next=...`; `POST /api/auth/login` sai mật khẩu trả `401` (`Email hoặc mật khẩu không đúng.`); giao diện Desktop/Mobile không tràn ngang, `0` lỗi console |

### 3.3. Phần chưa thể kiểm thử E2E trực tiếp
- Các màn hình sau đăng nhập (`/posts`, `/posts/new`, `/taxonomies`, `/media`, `/users`, `/account`), upload ảnh thật lên Cloudinary và gọi webhook revalidate sang `apps/blog` thật chưa bấm thủ công qua trình duyệt vì agent tuân thủ `03-security-baseline.md` (không đọc file `.env` lấy mật khẩu tài khoản thật) và `apps/blog` đang được phát triển song song ở nhánh `agent/P02`. Toàn bộ luồng nghiệp vụ đã được bao phủ bằng 18 unit/integration tests trong `apps/cms/src/__tests__/`.

---

## 4. Rủi ro / Việc còn dở (Blockers)
- **0 Blocker kỹ thuật** để duyệt review và merge nhánh `agent/P03`.
- **Lưu ý vận hành Vercel Free:** Giới hạn payload Serverless Function trên Vercel Hobby Free là `4.5MB` (trong khi schema cho phép tối đa `5MB`); UI đã hướng dẫn khuyến nghị ảnh `< 2MB`.
- **Lưu ý khi merge `main` cùng `agent/P02`:** Cả `P02` và `P03` có thể cùng cập nhật `pnpm-lock.yaml`; nếu gặp conflict lockfile khi merge, chỉ cần chạy lại `pnpm install` trên `main`.

---

## 5. Cross-Branch Requests
- **Không có (0 yêu cầu).** Toàn bộ schema DB (`packages/db`) và shared schemas/helpers (`packages/shared`) từ Pha 0 đã đáp ứng đủ cho Pha 1 CMS.

---

## 6. Next Action
1. Người dùng chạy CMS tại local với tài khoản `ADMIN` đã seed để nghiệm thu nhanh luồng đăng nhập, tạo `EDITOR`, viết bài + upload Cloudinary và kiểm tra nút **"Xem bài trên Blog"** / **"Copy link"**:
   ```powershell
   pnpm run dev:cms
   ```
2. Kiểm tra lịch sử commit trên nhánh `agent/P03` và duyệt merge về `main` (`READY_FOR_MERGE_REVIEW`).
3. Sau khi cả `agent/P02` (`apps/blog`) và `agent/P03` (`apps/cms`) cùng merge vào `main`, chạy kiểm thử liên thông CMS → `POST {BLOG_URL}/api/revalidate` → Blog (Pha tích hợp).
