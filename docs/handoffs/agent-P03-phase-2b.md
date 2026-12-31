# Handoff — Agent P03 (Phase 2B: Minimal Admin CMS Redesign `apps/cms`)

## 1. Context
- **Task ID:** `P2B-CMS` (Phase 2B — Minimal Admin Redesign theo phong cách Ghost / Linear)
- **Branch:** `agent/P03`
- **Base Commit:** `684eeba` (`fix(blog): load root env via forceReload and remove edge-incompatible instrumentation`)
- **Trạng thái:** `IN_REVIEW` (chờ người dùng duyệt `MERGE_TO_MAIN`)

---

## 2. Đã hoàn thành

Toàn bộ mã nguồn chỉ chỉnh sửa trong `apps/cms/src/**` (19 file sửa + 2 file mới; không sửa `package.json`, `pnpm-lock.yaml`, `packages/db/**`, `packages/shared/**` hay `apps/blog/**`). Bảo toàn 100% logic Auth/RBAC, Cloudinary upload, SEO panel, 301 redirect và webhook `/api/revalidate`.

### 2.1. Bảng màu Ghost / Linear, Font `Inter` & `.cms-prose`
- `apps/cms/src/app/layout.tsx`: chuyển sang font **`Inter`** (`next/font/google`, `subsets: ['latin', 'vietnamese']`, `variable: '--font-inter'`).
- `apps/cms/src/app/globals.css`: loại bỏ hoàn toàn bảng màu xanh cổ vịt cũ (`#0f766e`); áp dụng token tối giản `#FFFFFF` (nền chính), `#F8F9FA` (sidebar), `#F3F4F6` (hover), `#E5E7EB` (viền mảnh `1px`), `#11181C` / `#5F6368` (chữ chính/phụ), `#18181B` / `#27272A` (nút hành động chính đen than), `#B8502A` (nhấn đất nung đồng bộ thương hiệu Blog); tinh chỉnh `.cms-prose` khớp nhịp đọc `.article-prose` của `apps/blog` (khổ `70ch`, `h2` gạch phân cách mảnh, `blockquote` viền trái `#B8502A`).

### 2.2. Thu gọn Sidebar `216px` & Chuẩn hóa UI Primitives
- `apps/cms/src/components/layout/CmsShell.tsx`: thu hẹp sidebar desktop xuống **`w-[216px]`**, bỏ icon cây dừa xanh teal, thay bằng header chữ gọn `Đà Nẵng Homestay` + nhãn `CMS`, vạch active đất nung `#B8502A` và chân trang tài khoản 1 khối phẳng gọn.
- `apps/cms/src/components/ui/StatusBadge.tsx`, `CopyLinkButton.tsx`, `ConfirmDialog.tsx`: trạng thái dùng chấm màu + chữ 1 dòng `whitespace-nowrap` (`● Đã xuất bản`, `● Bản nháp`, `● Lưu trữ`), thêm chế độ nút icon `28×28px` (`iconOnly`, `shrink-0`) và chuẩn hóa bo góc `rounded-md` / `rounded-lg`.

### 2.3. Nâng cấp `/posts` — Toolbar 1 dòng & Bảng chống tràn ngang tại `1280px`
- `apps/cms/src/components/posts/PostsTableClient.tsx` & `apps/cms/src/app/(dashboard)/posts/loading.tsx`:
  - Xóa 4 card thống kê lớn chiếm chiều cao.
  - Gom bộ lọc vào **1 thanh toolbar duy nhất trên 1 dòng** ở desktop: 4 tab trạng thái tích hợp số đếm `tabular-nums` (`Tất cả`, `Đã xuất bản`, `Bản nháp`, `Lưu trữ`) + ô tìm kiếm + select danh mục + nút tải lại.
  - Bảng desktop dùng `table-fixed` với cột `Bài viết` linh hoạt (`min-w-0`), `Danh mục` `144px`, `Trạng thái` `114px`, `Cập nhật` `96px` (`dd/MM/yyyy` `tabular-nums`), `Thao tác` `180px` chứa đủ 5 nút vuông `28×28px` hiển thị 100% không tràn ngang; giữ chế độ card xếp dọc mượt trên Mobile `375px`.

### 2.4. Nút "Chèn khung Review chuẩn" trên Tiptap & Đồng bộ toàn bộ trang quản trị
- `apps/cms/src/components/editor/review-template.ts` & `TiptapEditor.tsx`: thêm nút **"Chèn khung Review chuẩn"** trên toolbar; chèn thẳng khi editor trống và hiện thanh xác nhận gọn ngay dưới toolbar (**"Chèn vào cuối bài"** / **"Thay thế nội dung"** / **"Hủy"**) khi đã có nội dung để không làm mất chữ đang viết. HTML mẫu chỉ dùng đúng 7 thẻ thuộc whitelist 12 thẻ của `apps/blog` (`h2`, `h3`, `p`, `strong`, `ul`, `li`, `blockquote`, `0` thẻ `<h1>`), gồm đủ 4 khối (Thông tin nhanh, Tiêu chí & Tổng quan khu vực, Đánh giá chi tiết + Địa chỉ + Điểm ấn tượng `We love`, Kinh nghiệm đặt phòng).
- `apps/cms/src/__tests__/review-template.test.ts`: thêm 2 unit test khóa chặt whitelist thẻ và 4 phần nội dung mẫu.
- Đồng bộ phong cách Ghost/Linear (`rounded-md`/`rounded-lg`, `tabular-nums`, `#18181B` primary, `#B8502A` accent) cho toàn bộ các trang còn lại: `LoginForm.tsx`, `PostForm.tsx`, `SeoPanel.tsx`, `posts/[id]/loading.tsx`, `TaxonomiesClient.tsx`, `MediaPickerModal.tsx`, `MediaLibraryClient.tsx`, `UsersClient.tsx`, `users/page.tsx`, `ChangePasswordForm.tsx`.

---

## 3. Kết quả kiểm thử & Kiểm chứng giao diện thực tế

### 3.1. Kết quả lệnh kiểm tra tự động
| Lệnh kiểm tra | Exit code | Chi tiết |
| :--- | :---: | :--- |
| `pnpm run typecheck` | `0` | Pass 4/4 workspace (`@danang/shared`, `@danang/db`, `@danang/blog`, `@danang/cms`) |
| `pnpm run lint` | `0` | Pass 4/4 workspace (0 lỗi, 0 cảnh báo) |
| `pnpm run test` | `0` | **66/66 tests passed** (`@danang/shared`: 18; `@danang/db`: 5; `@danang/blog`: 23; `@danang/cms`: **20**) |
| `pnpm run build` | `0` | Build thành công 4/4 workspace (`apps/cms`: `- Environments: .env`, font `Inter` self-hosted, 24 route + Middleware 34.6 kB) |
| `python .agent/skills/security-audit/scripts/scan_secrets.py` | `0` | `OK: Không phát hiện secret hoặc file .env bị track trong Git.` |

### 3.2. Kết quả đo trực tiếp trên trình duyệt (Desktop `1280×800` & Mobile `375×812`)
- **Sidebar `<aside>`:** rộng chính xác **`216px`**, header `Đà Nẵng Homestay` + `CMS` (không còn icon cây dừa), chân trang 1 khối phẳng.
- **`/posts` tại `1280×800`:** 4 card thống kê đã xóa; thanh lọc (4 tab trạng thái kèm số đếm + ô tìm kiếm + select danh mục + nút tải lại) nằm trọn trên **1 dòng**; `html`/`body` = `1280px`, `table` = `1006.4px` khớp khung bọc (`0px` tràn ngang); toàn bộ 6 badge `● Đã xuất bản` cao `15.99px` (`whitespace-nowrap`, không bẻ dòng); cột **Thao tác** (`180px`) hiển thị trọn vẹn cả 5 nút vuông **`28×28px`** (`right` tối đa `1239.2px <= 1280px`, không cắt góc).
- **`/posts` tại `375×812`:** `0px` tràn ngang, bảng ẩn và chuyển mượt sang danh sách thẻ dọc.
- **`/posts/new` tại `1280×800`:** bấm **"Chèn khung Review chuẩn"** khi editor trống chèn đủ 4 khối (`0` thẻ `<h1>` trong `.cms-prose`); bấm lần 2 khi có nội dung hiện thanh xác nhận **Chèn vào cuối bài / Thay thế nội dung / Hủy** không ghi đè mất chữ.
- **`/login`, `/taxonomies`, `/media`, `/users`, `/account`:** đồng bộ Ghost/Linear, `0px` tràn ngang, `0` lỗi console.
- **Lưu ý phát hiện & đã sửa ngay trong quá trình đo UI:** ban đầu cột `Thao tác` rộng `144px` khiến 5 nút bị nén ngang còn `20×28px`; đã mở rộng cột lên `180px` kèm `shrink-0` và đo lại xác nhận toàn bộ đạt chuẩn `28×28px`.

---

## 4. Rủi ro / Việc còn dở (Blockers)
- **0 Blocker kỹ thuật** để duyệt review và merge nhánh `agent/P03` về `main`.
- **Lưu ý môi trường build:** `next/font/google` (`Inter` trên CMS, `Lora` & `Be Vietnam Pro` trên Blog) yêu cầu có kết nối mạng khi chạy `pnpm run build` lần đầu để Next.js tải và đóng gói font (lúc runtime hoàn toàn self-hosted).

---

## 5. Cross-Branch Requests
- **Không có (0 yêu cầu).**

---

## 6. Next Action
1. Người dùng xem lại lịch sử commit trên nhánh `agent/P03` và duyệt merge về `main` (`READY_FOR_MERGE_REVIEW`).
2. Nếu đang mở bản CMS cũ trên cổng `3001`, khởi động lại `pnpm run dev:cms` sau khi đồng bộ/merge để trải nghiệm giao diện Pha 2B mới nhất.
