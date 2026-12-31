# Handoff — Agent P02 (Phase 2B: Editorial Redesign `apps/blog`)

## 1. Context
- **Task ID:** `P2B-Blog-UI` (Phase 2B — Editorial Redesign theo phong cách Sawday's Detour + Vietnam Coracle)
- **Branch:** `agent/P02`
- **Base Commit:** `40f949c` (`test(blog): use vi.stubEnv with placeholder fixtures in tests`)
- **Trạng thái:** `IN_REVIEW` (chờ người dùng duyệt `MERGE_TO_MAIN`)

---

## 2. Đã hoàn thành

### 2.1. Bảng màu Editorial, Typography & Cấu hình Env (`apps/blog`)
- `apps/blog/next.config.ts`: giữ nguyên cấu hình `loadEnvConfig(monorepoRoot, process.env.NODE_ENV !== 'production', console, true)` và `images.remotePatterns` (`res.cloudinary.com`, `images.unsplash.com`, tùy chọn `NEXT_PUBLIC_MEDIA_HOSTNAME`).
- Xóa `apps/blog/src/instrumentation.ts` theo xác nhận đồng bộ cấu hình nạp env qua `next.config.ts`.
- `apps/blog/src/app/globals.css` & `apps/blog/src/app/layout.tsx`:
  - Gỡ bỏ hoàn toàn tông xanh cổ vịt `#0F5C6E` (`ocean`) và bo góc kiểu pill/card dày.
  - Áp dụng bảng màu giấy ấm `#FCFBFA`, bề mặt `#FFFFFF`, nền phụ `#F4F1EC`, hộp thông tin `#F6F2EC`, viền `1px` `#E6E2DC`, chữ `#18181B` / `#52525B`, màu nhấn **Đất nung (Terracotta) `#B8502A`** (`hover: #9A3F1E`, tint nhẹ `#FDF4F0`).
  - Đổi font sang **`Newsreader`** (variable, `normal`/`italic`, `vietnamese`, ưu tiên nét thanh lịch `400`–`500`) kết hợp **`Plus Jakarta Sans`** (`vietnamese`) qua `next/font/google`.
  - Đồng bộ bo góc chuẩn báo/tạp chí `rounded-sm` / `rounded-md` (`4px–6px`).
- `apps/blog/src/lib/site-config.ts`: bổ sung `SITE_WORDMARK = 'Đà Nẵng Homestay'` và helper `getCategoryNavLabel` cho 4 nhãn điều hướng ngắn gọn (giữ nguyên `SITE_NAME = 'Review Homestay Đà Nẵng'` trong `<title>`, metadata SEO và JSON-LD).

### 2.2. Header 1 dòng gọn & Footer tối giản
- `apps/blog/src/components/layout/site-header.tsx`, `site-desktop-nav.tsx`, `site-mobile-nav.tsx`, `site-footer.tsx`:
  - Topbar cố định đúng 1 dòng `h-16`, bỏ hẳn icon vuông `ĐN` và dòng phụ đề, thay bằng wordmark `Đà Nẵng Homestay`.
  - Rút gọn 4 nhãn nav Desktop có `whitespace-nowrap` không bẻ dòng: `Khu vực` (`review-khu-vuc`), `Theo nhu cầu` (`theo-nhu-cau`), `Giá rẻ & View` (`gia-re-view-dep`), `Cẩm nang` (`cam-nang-review`), gạch chân Terracotta khi active.
  - Giữ menu Mobile (`375px`) gọn, dễ đóng bằng `Escape` hoặc chuyển trang.

### 2.3. Trang chủ `/` & Thẻ bài viết (Sawday's Detour)
- `apps/blog/src/components/blog/post-card.tsx` & `post-list-section.tsx`:
  - Hỗ trợ `variant="lead"` (Editorial Lead 2 cột ảnh `16:10` lớn + nội dung bên cạnh trên Desktop) cho bài đầu tiên ở trang 1 khi không lọc tag, nối tiếp lưới 3 cột sạch.
  - `PostCard` không khung nặng: ảnh `16:10` bo `rounded-sm` (`4px`), danh mục chữ hoa cỡ nhỏ màu đất nung, tiêu đề `Newsreader` rõ nét, mô tả 2–3 dòng, dòng đáy gồm tên tác giả + ngày đăng.
- `apps/blog/src/components/blog/tag-filter-bar.tsx` & `apps/blog/src/app/page.tsx`: masthead mở đầu gọn thoáng, thanh lọc chủ đề 1 hàng cuộn ngang ít tương phản nền để tôn ảnh bài viết.

### 2.4. Trang danh mục `/danh-muc/[slug]` & Bài viết `/bai-viet/[slug]` (Vietnam Coracle)
- `apps/blog/src/app/danh-muc/[slug]/page.tsx`: mở đầu bằng `<h1>` (`Newsreader`) + mô tả tiêu chí chuyên mục + dải chuyển nhanh chuyên mục dạng text mảnh, phân tách bằng đường kẻ `1px` trước lưới bài viết.
- `apps/blog/src/app/bai-viet/[slug]/page.tsx`, `editorial-disclosure.tsx`, `table-of-contents.tsx`, `related-posts.tsx`:
  - Giữ khung đọc `68ch`, đúng 1 `<h1>`, byline tác giả (`post.author.name` only), ngày đăng/cập nhật, thời gian đọc, Mục lục tối giản (đường kẻ trái sticky desktop / `<details>` mobile).
  - Tinh chỉnh `.article-prose blockquote` thành hộp **Thông tin nhanh / Điểm ấn tượng** (`border-left: 3px solid #B8502A`, nền `#F6F2EC`, chữ đứng dễ đọc cho `Địa chỉ / Khoảng giá / We love` từ CMS).
  - Bổ sung khối tĩnh **"Cam kết đánh giá độc lập"** (`EditorialDisclosure`) đặt ngay cuối nội dung bài trước khối 3 bài viết liên quan.
- `apps/blog/src/components/ui/state-blocks.tsx`, `apps/blog/src/app/error.tsx`, `apps/blog/src/app/not-found.tsx`, `pagination.tsx`, `breadcrumbs.tsx`: bỏ pill hồng "Lỗi tải trang" và card `rounded-2xl`, đồng bộ tối giản theo bảng màu mới.

### 2.5. Bảo toàn chức năng & Kiểm thử
- Giữ nguyên toàn bộ `generateMetadata`, Open Graph, Twitter Card, JSON-LD (`Article` + `BreadcrumbList`), `sitemap.ts`, `robots.ts`, redirect, HTML sanitizer (bảo toàn `rel="nofollow sponsored noopener noreferrer"`) và webhook `POST /api/revalidate`.
- Bổ sung thêm unit test cho `getCategoryNavLabel` tại `apps/blog/src/lib/__tests__/seo-and-redirects.test.ts` (**24/24** test `@danang/blog`, **47/47** toàn workspace).

---

## 3. Kết quả `/review` & Kiểm chứng thực tế

### 3.1. Kết quả rà soát `code-review`, `seo-blog-audit`, `security-audit`
- **Blocker:** `0`
- **Warning:** `0`
- **Nit đã xử lý trước commit:**
  - `post-list-section.tsx`: chỉ hiện đường kẻ đáy dưới bài Editorial Lead khi `gridPosts.length > 0`.
  - `seo-and-redirects.test.ts`: bổ sung unit test cho `getCategoryNavLabel`.
- **Verdict:** `APPROVE`

### 3.2. Kết quả chạy lệnh kiểm tra thực tế
| Lệnh / Kiểm tra | Exit code | Chi tiết |
| :--- | :---: | :--- |
| Quét token cũ trong `apps/blog/src/**` | `0` | `0` vết `ocean`, `#0f5c6e`, `rounded-xl/2xl/full`, `danger-soft`, `Lora`, `Be_Vietnam_Pro`; đã xóa `src/instrumentation.ts` |
| `pnpm run typecheck` | `0` | Pass 4/4 workspace |
| `pnpm run lint` | `0` | Pass 4/4 workspace (0 lỗi, 0 cảnh báo) |
| `pnpm run test` | `0` | **47/47 tests passed** (`@danang/shared`: 18; `@danang/db`: 5; `@danang/blog`: **24**) |
| `pnpm run build` | `0` | Build thành công 4/4 workspace (`Newsreader` + `Plus Jakarta Sans`, `@danang/blog`: 177 B page JS / 111 kB First Load JS) |
| Live smoke check (`next dev` kết nối DB thật) | `0` | Pass `/`, `/danh-muc/review-khu-vuc`, `/sitemap.xml`, `/bai-viet/...` (`EditorialDisclosure` + `Mục lục` + `Bài viết liên quan` + JSON-LD + 1 `<h1>`), `404` thực và `POST /api/revalidate` (`401`/`200`) |
| `python .agent/skills/security-audit/scripts/scan_secrets.py` | `0` | Không phát hiện secret hoặc file `.env` bị track trong Git |

---

## 4. Rủi ro / Việc còn dở (Blockers)
- **0 Blocker kỹ thuật** để duyệt `MERGE_TO_MAIN`.
- Lưu ý môi trường dev đa worktree: khi xem giao diện Pha 2B trước lúc merge, cần chạy `pnpm run dev:blog` tại worktree `D:\danang-p02` (không phải repo chính `D:\danang-homestay-review-seo` đang ở nhánh `main`).

---

## 5. Cross-Branch Requests
- Không có phát sinh yêu cầu sửa chéo mới so với Pha 1 (giữ nguyên đề xuất bổ sung `NEXT_PUBLIC_GSC_VERIFICATION=""` và `NEXT_PUBLIC_GA_ID=""` vào `.env.example` cho `agent/P01`).

---

## 6. Next Action
1. Người dùng duyệt `MERGE_TO_MAIN` cho nhánh `agent/P02` (đã gồm Pha 1 + Pha 2B Editorial Redesign).
2. Sau khi merge về `main`, kéo mới tại repo chính `D:\danang-homestay-review-seo` và khởi động lại `pnpm run dev:blog` để áp dụng giao diện mới trên nhánh chính.
