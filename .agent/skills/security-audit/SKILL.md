---
name: security-audit
description: Rà soát chuyên sâu bảo mật cho hệ thống Da Nang Homestay Review (Admin CMS Auth/RBAC, chống XSS khi render nội dung Tiptap lên Blog, kiểm tra upload ảnh, xác thực webhook revalidate và quét rò rỉ secret). Dùng khi yêu cầu audit bảo mật, rà soát PR đụng vào đăng nhập, phân quyền, upload file, render HTML, API hoặc trước khi release. Không dùng để viết tính năng UI thông thường.
---

# Security Audit (Blog & Admin CMS)

## Quy trình kiểm tra
1. Chạy script quét nhanh secret trong các file đang theo dõi bằng Git:
   `python .agent/skills/security-audit/scripts/scan_secrets.py`
2. Rà soát trực tiếp **4 điểm nóng bảo mật** của dự án:
   - **Xác thực & Phân quyền trên `apps/cms`:**
     - Toàn bộ route quản trị, Route Handler `/api/**` và Server Action đều kiểm tra session ở server trước khi đọc/ghi DB.
     - Kiểm tra phân quyền rõ giữa `ADMIN` (quản lý tài khoản, cấu hình, xóa vĩnh viễn) và `EDITOR` (tạo/sửa bài viết); không tin `role` hay `authorId` gửi từ client.
     - Cookie phiên dùng `HttpOnly`, `SameSite=Lax` (hoặc `Strict`), và `Secure` ở môi trường production; mật khẩu băm bằng `argon2` hoặc `bcrypt`/`scrypt`.
   - **Chống XSS giữa CMS và Public Blog:**
     - Kiểm tra nội dung Tiptap khi hiển thị ở `apps/blog` đã đi qua lớp làm sạch (ví dụ `isomorphic-dompurify` với whitelist thẻ/thuộc tính rõ ràng hoặc render từ JSON AST an toàn).
     - Chặn các thẻ nguy hiểm (`script`, `iframe` không kiểm soát, thuộc tính `on*`, URL `javascript:`).
   - **Bảo mật API Upload ảnh (Cloudinary / R2):**
     - Chỉ người dùng đã đăng nhập CMS mới được gọi API upload hoặc xin signed URL.
     - Xác thực định dạng ảnh (JPEG/PNG/WebP) và giới hạn dung lượng (tối đa 5MB) ở phía server; không cho phép upload SVG thô chưa lọc (tránh XSS qua file SVG).
   - **Bảo mật Webhook `/api/revalidate` & Cấu hình chung:**
     - Endpoint trên `apps/blog` kiểm tra `x-revalidate-secret` bằng `crypto.timingSafeEqual`, trả `401` khi thiếu/sai khóa và không để lộ giá trị khóa trong log.
     - Kiểm tra `apps/blog` không vô tình lộ API nội bộ, danh sách bài `DRAFT` hoặc dữ liệu bảng `users` (như `email`, `password_hash`) ra HTML/API công khai.
3. Rà soát thêm: không dùng SQL nối chuỗi, không mở `CORS: *` kèm credentials, không đưa `.env` vào repo.

## Đầu ra bắt buộc
Xuất báo cáo theo thứ tự ưu tiên **Critical → High → Medium → Low**, mỗi phát hiện ghi rõ: `file:dòng` → lỗ hổng → kịch bản rủi ro → cách khắc phục tối thiểu. Không tự ý thay đổi kiến trúc auth/bảo mật khi chưa được xác nhận.
