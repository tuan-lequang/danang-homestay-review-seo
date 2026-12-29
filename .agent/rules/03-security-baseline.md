---
description: Rào chắn bảo mật tối thiểu áp dụng cho toàn bộ mã nguồn Blog, Admin CMS và Database.
---

# Security Baseline

- Không hardcode API key, `DATABASE_URL`, `AUTH_SECRET`, `REVALIDATE_SECRET`, Cloudinary/R2 credentials hay mật khẩu trong code, seed, test hoặc tài liệu. Luôn đọc từ biến môi trường và cập nhật `.env.example` bằng giá trị mẫu giả.
- Không đọc, in ra log hoặc đưa file `.env`, `.env.local`, credential vào staging Git.
- Không ghép chuỗi thô cho truy vấn SQL; luôn dùng Drizzle ORM query builder hoặc parameterized query.
- Mọi route, API và Server Action trong `apps/cms` (trừ trang đăng nhập) phải kiểm tra session và quyền (`ADMIN`/`EDITOR`) ở phía server, không tin `userId` hoặc `role` gửi từ client.
- Mọi nội dung HTML xuất từ trình soạn thảo Tiptap phải được sanitize an toàn trước khi render trên `apps/blog` để chặn XSS.
- API upload ảnh phải kiểm tra định dạng tệp hợp lệ (JPEG/PNG/WebP) và giới hạn dung lượng (tối đa 5MB) ở phía server.
- Endpoint `/api/revalidate` trên `apps/blog` phải xác thực header `x-revalidate-secret` bằng so sánh hằng thời gian (`crypto.timingSafeEqual`).
- Khi ghi log lỗi, che toàn bộ thông tin nhạy cảm (cookie, token, mật khẩu, chuỗi kết nối DB).
