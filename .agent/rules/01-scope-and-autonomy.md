---
description: Mức kiểm soát Cân bằng - quy định khi nào agent tự xử lý, khi nào dừng hỏi và khi nào bị cấm.
---

# Scope & Autonomy Policy (Balanced)

## 1. Tự thực hiện (không cần dừng hỏi)
- Sửa bug nhỏ, bổ sung unit test, cập nhật docstring/README cục bộ trong phạm vi task hiện tại.
- Refactor nhỏ bên trong 1 module mà không làm đổi API contract, chữ ký hàm public hay schema dữ liệu.
- Tạo hoặc sửa các file nằm đúng danh sách `allowed_paths` của task được giao.

## 2. Phải dừng lại đề xuất phương án và chờ xác nhận
- Thay đổi kiến trúc hệ thống, luồng xác thực/phân quyền hoặc cấu trúc thư mục gốc.
- Thêm/gỡ/nâng cấp dependency lớn (framework, ORM, SDK trả phí).
- Tạo hoặc chỉnh sửa schema Database, file migration hoặc seed dữ liệu.
- Thay đổi API endpoint, request/response payload hoặc mã lỗi hiện có.
- Sửa file nằm ngoài phạm vi task được giao hoặc refactor diện rộng trên 3 module cùng lúc.
- Thay đổi cấu hình CI/CD, Docker, deployment hoặc biến môi trường mẫu.

## 3. Tuyệt đối không tự thực hiện
- Sửa hoặc xóa trực tiếp nhánh `main` / branch của agent khác.
- Tự ý chạy lệnh phá hủy dữ liệu (`DROP`, `TRUNCATE`, `git reset --hard`, `git push --force`, xóa hàng loạt file).
- Báo "hoàn thành" khi chưa chạy lệnh kiểm tra tương ứng hoặc chưa nêu rõ những phần chưa thể kiểm thử (kèm lý do).
