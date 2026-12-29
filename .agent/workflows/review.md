---
description: Review code, rà nhanh bảo mật và kiểm tra SEO trên diff của nhánh hiện tại.
---

1. Áp dụng skill `code-review` cho toàn bộ thay đổi của nhánh hiện tại so với `main` (`git diff main...HEAD`).
2. Nếu diff có chỉnh sửa trong `apps/blog/**` hoặc phần cấu hình SEO/slug trong `apps/cms/**`, áp dụng thêm skill `seo-blog-audit`.
3. Nếu diff có chỉnh sửa liên quan đến đăng nhập, phân quyền, upload ảnh, render HTML từ Tiptap, `/api/revalidate` hoặc biến môi trường, áp dụng thêm skill `security-audit`.
4. Tổng hợp báo cáo theo thứ tự Blocker → Warning → Nit và dừng lại chờ người dùng xác nhận trước khi sửa code.
