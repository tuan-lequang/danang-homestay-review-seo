---
name: db-api-architect
description: Thiết kế schema PostgreSQL bằng Drizzle ORM (packages/db), viết migration an toàn có hướng rollback, định nghĩa Zod validation (packages/shared) và chuẩn hóa API/Server Action giữa Admin CMS và Public Blog. Dùng khi thêm/sửa bảng, viết migration, xây dựng query lấy bài liên quan, xử lý chuyển hướng 301 hoặc tạo/sửa endpoint API. Không dùng cho chỉnh sửa giao diện CSS/HTML thuần.
---

# Database, Migration & API Architect

## 1. Phạm vi & kỷ luật Monorepo
- Toàn bộ định nghĩa bảng, migration và query dùng chung đặt tại `packages/db`; Zod validation và helper (`slugify`, SEO checker) đặt tại `packages/shared`.
- Trước khi tạo hoặc sửa schema/migration, luôn trình bày danh sách bảng, cột, khóa ngoại, index và ảnh hưởng đến dữ liệu hiện có để chờ xác nhận.
- Chỉ nhánh `agent/P01` được chỉnh sửa trực tiếp `packages/db/**` và `packages/shared/**`.

## 2. Quy chuẩn thiết kế Schema (Drizzle + PostgreSQL Neon)
- Bộ bảng cốt lõi gồm: `users` (role `ADMIN`/`EDITOR`), `categories`, `posts`, `tags`, `post_tags`, `media`, `redirects`.
- Đánh index bắt buộc cho các truy vấn nóng của SEO Blog:
  - `posts.slug` (UNIQUE)
  - `(posts.status, posts.published_at DESC)` phục vụ trang chủ Blog Overview và `sitemap.xml`
  - `posts.category_id` và `post_tags(post_id, tag_id)` phục vụ lọc danh mục và truy vấn 3 bài liên quan
  - `redirects.from_path` (UNIQUE) phục vụ tra cứu chuyển hướng 301 nhanh
- Mọi migration thay đổi bảng đã có dữ liệu phải đi theo hướng an toàn (thêm cột nullable → backfill → đặt `NOT NULL`) và ghi rõ kế hoạch rollback.

## 3. Quy tắc nghiệp vụ dữ liệu & Validation
- **Tách 2 mức validate trong `packages/shared`:**
  - `DRAFT` (Lưu nháp): chỉ bắt buộc `title` (cho phép để trống tạm các trường SEO/ảnh cover để biên tập viên lưu dở).
  - `PUBLISHED` (Xuất bản): bắt buộc đủ `title`, `slug` hợp lệ (`kebab-case` không dấu), `excerpt`, `content`, `cover_image_url`, `cover_image_alt`, `category_id`, `meta_title`, `meta_description`.
- **Bảo toàn SEO khi đổi Slug:** Nếu cập nhật `slug` của một bài viết đã từng `PUBLISHED`, tự động ghi 1 bản ghi mới vào bảng `redirects` (`from_path` → `to_path`, mã `301`) trong cùng một database transaction.
- **Thuật toán lấy 3 bài viết liên quan:** Chỉ lấy bài có `status = PUBLISHED` và `id` khác bài hiện tại; ưu tiên bài cùng `category_id` hoặc trùng nhiều `tag` nhất, nếu chưa đủ 3 bài thì tự động bù bằng các bài `PUBLISHED` mới nhất.
- **Cảnh báo trùng từ khóa mục tiêu:** Khi lưu/xuất bản bài có `target_keyword`, kiểm tra và trả về cảnh báo (không chặn lưu nháp) nếu đã có bài `PUBLISHED` khác dùng cùng `target_keyword`.

## 4. Chuẩn API & Đồng bộ giữa CMS và Blog
- Trả về cấu trúc lỗi JSON nhất quán kèm mã trạng thái HTTP đúng ngữ nghĩa (`400`/`422` lỗi dữ liệu, `401` chưa đăng nhập, `403` không đủ quyền, `404` không tìm thấy, `409` trùng slug).
- Mọi thao tác Xuất bản, Cập nhật bài đang `PUBLISHED`, Gỡ bài hoặc Xóa bài từ `apps/cms` phải gọi `POST {BLOG_URL}/api/revalidate` (kèm header `x-revalidate-secret` và payload `{ slug, oldSlug?, categorySlug? }`) để làm mới cache trang chủ, trang chi tiết, bài liên quan và `/sitemap.xml`.
- Nếu webhook revalidate lỗi tạm thời, ghi log rõ ràng và trả cảnh báo nhẹ trên CMS để quản trị viên biết thay vì làm hỏng giao dịch lưu DB.
