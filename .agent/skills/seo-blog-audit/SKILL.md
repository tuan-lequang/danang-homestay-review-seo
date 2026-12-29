---
name: seo-blog-audit
description: Kiểm tra toàn diện SEO On-page và Technical SEO cho website review homestay Đà Nẵng (URL slug, Meta tags, Heading, JSON-LD, sitemap.xml, robots.txt, internal linking 3 bài liên quan, tối ưu ảnh và từ khóa mục tiêu). Dùng khi tạo hoặc chỉnh sửa trang trong apps/blog, form cấu hình SEO trong apps/cms hoặc trước khi merge tính năng hiển thị bài viết. Không dùng cho tác vụ xác thực đăng nhập hoặc cấu hình CI thuần túy.
---

# SEO Blog Audit (Da Nang Homestay Review)

## Checklist kiểm tra bắt buộc
1. **URL & Indexing:**
   - Slug tiếng Việt chuyển không dấu, `kebab-case`, chỉ chứa `a-z`, `0-9`, `-` (ví dụ: `review-homestay-gan-bien-my-khe-da-nang`).
   - Có file `robots.ts` chặn index các trang hệ thống/API và khai báo rõ đường dẫn `Sitemap`.
   - Có `sitemap.ts` sinh động từ các bài viết `status = PUBLISHED` kèm `lastModified`.
   - Mọi trang chi tiết có thẻ `canonical` chính xác và trang phân trang/lọc không tạo trùng lặp nội dung.
2. **Meta Tags & Open Graph:**
   - `title` (Meta Title): duy nhất mỗi bài, khuyến nghị 50–60 ký tự.
   - `description` (Meta Description): duy nhất mỗi bài, khuyến nghị 140–160 ký tự.
   - Đủ `og:title`, `og:description`, `og:image`, `og:type = article` và Twitter Card.
3. **Cấu trúc bài viết kiểu báo điện tử (Heading & Schema):**
   - Đúng **1 thẻ `h1`** duy nhất cho tiêu đề bài viết; nội dung dùng đúng thứ tự `h2` → `h3`, không nhảy cóc cấp heading.
   - Chèn dữ liệu có cấu trúc JSON-LD: `Article` (hoặc `BlogPosting`) kèm tác giả, ngày đăng, ngày cập nhật, ảnh đại diện và `BreadcrumbList`.
4. **Internal Linking (3 bài liên quan):**
   - Cuối mỗi bài viết luôn hiển thị đúng tối đa 3 bài `PUBLISHED` khác bài hiện tại (ưu tiên cùng khu vực/danh mục hoặc cùng tag, fallback sang bài mới nhất nếu chưa đủ 3).
   - Link sử dụng thẻ `<a>` / `<Link>` tiêu chuẩn có văn bản neo rõ nghĩa (tránh dùng nút `onClick` ẩn URL với Googlebot).
5. **Tốc độ tải & Hình ảnh (Core Web Vitals):**
   - Ảnh cover bài viết đặt `priority` (tối ưu LCP), có kích thước `width`/`height` hoặc `aspect-ratio` cố định (tránh nhảy bố cục CLS).
   - Mọi ảnh trong bài bắt buộc có thuộc tính `alt` mô tả nội dung thay vì để trống.
6. **Quản lý 15 từ khóa mục tiêu (trên CMS):**
   - Kiểm tra có cảnh báo nếu quản trị viên đặt trùng `target_keyword` giữa 2 bài đã xuất bản (tránh Keyword Cannibalization).

## Đầu ra bắt buộc
Liệt kê từng hạng mục theo trạng thái `PASS` / `FAIL` kèm đường dẫn file cần sửa trước khi duyệt merge.
