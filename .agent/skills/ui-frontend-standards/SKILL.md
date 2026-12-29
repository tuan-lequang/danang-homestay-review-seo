---
name: ui-frontend-standards
description: Thiết kế và chuẩn hóa giao diện Frontend cho Website Blog review homestay (apps/blog) và trang quản trị Admin CMS (apps/cms), đảm bảo thẩm mỹ tạp chí du lịch, design tokens nhất quán, responsive, đủ trạng thái UI và tối ưu Core Web Vitals. Dùng khi tạo mới hoặc chỉnh sửa màn hình, component, layout, CSS/Tailwind và review UI. Không dùng cho tác vụ database, migration hoặc API thuần túy.
---

# UI & Frontend Standards (Blog & Admin CMS)

## 1. Quy chuẩn chung
- **Design Tokens trước khi viết component:** Thống nhất màu sắc, font chữ, thang khoảng cách (`spacing`), bo góc và đổ bóng trong biến CSS / cấu hình Tailwind của từng app; không rải mã màu hex tùy tiện trong từng component.
- **Đủ 4 trạng thái cho mọi khu vực tải dữ liệu:** `loading` (skeleton khớp bố cục thật để tránh nhảy khung hình), `empty` (thông báo rõ ràng + nút hành động), `error` (nguyên nhân ngắn gọn + nút thử lại), `success`.
- **Responsive & Accessibility:** Kiểm tra ít nhất 2 khung hình (Desktop từ 1280px trở lên và Mobile 375px); nút chỉ có icon bắt buộc có `aria-label`; trạng thái `hover`, `focus-visible` và `disabled` rõ ràng; hỗ trợ tiếng Việt có dấu mượt trên font chữ đã chọn.

## 2. Chuẩn riêng cho Website Công khai (`apps/blog`)
- **Thẩm mỹ Editorial / Tạp chí du lịch Đà Nẵng:** Tránh giao diện "nhựa AI" (không lạm dụng gradient tím/neon, không đổ bóng dày hoặc nhồi quá nhiều badge màu sắc trên cùng một thẻ). Ưu tiên bảng màu sáng thoáng, ấm áp/hơi hướng biển, tương phản chữ rõ dễ đọc.
- **Trang chủ Blog Overview (Blog Cards):** Mỗi thẻ chỉ hiển thị đúng trọng tâm: ảnh tỉ lệ cố định (`aspect-[16/10]` hoặc `aspect-[16/9]`), danh mục/khu vực gọn, tiêu đề (tối đa 2 dòng), mô tả ngắn (2–3 dòng) và ngày đăng.
- **Trang chi tiết bài viết phong cách báo điện tử:** Khổ chữ nội dung rộng khoảng `65ch` đến `72ch`, line-height thoáng (`1.7` đến `1.8`), phân cấp rõ `H1` → `H2` → `H3`, chú thích ảnh rõ ràng và khối **3 bài viết liên quan** nổi bật ở cuối bài.
- **Hiệu năng hiển thị (Core Web Vitals):** Dùng `next/image` kèm `width`/`height` hoặc `fill` trong khung có `aspect-ratio` cố định (chống CLS); đặt `priority` cho ảnh cover bài viết để tối ưu LCP.

## 3. Chuẩn riêng cho Website Quản trị (`apps/cms`)
- **Ưu tiên tốc độ thao tác nội dung:** Bố cục gọn dạng dashboard quản trị (sidebar điều hướng, bảng danh sách bài viết có bộ lọc trạng thái `DRAFT`/`PUBLISHED`/`ARCHIVED` và tìm kiếm nhanh).
- **Màn hình soạn thảo bài viết (Tiptap + SEO Panel):** Chia vùng soạn thảo chính và thanh bên cấu hình SEO (Meta Title có bộ đếm 50–60 ký tự, Meta Description 140–160 ký tự, URL Slug tự sinh có thể chỉnh tay, chọn Target Keyword kèm cảnh báo trùng lặp, và **khung Google SERP Preview** xem trước kết quả hiển thị trên Google).
- **Tải ảnh trong Editor:** Hộp thoại chèn ảnh hiển thị rõ ô nhập thuộc tính `alt` (bắt buộc nhập trước khi xuất bản bài).

## 4. Ràng buộc phạm vi
- Khi chỉnh sửa giao diện, không tự ý thay đổi schema DB, API contract hoặc xóa `data-testid`/selector đang phục vụ test tự động.
