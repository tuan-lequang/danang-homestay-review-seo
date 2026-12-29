---
name: spec-to-tasks
description: Chuyển yêu cầu nghiệp vụ hoặc mô tả tính năng thành tài liệu đặc tả kỹ thuật, danh sách task độc lập và phân vùng file sở hữu cho nhiều agent chạy song song. Dùng khi bắt đầu tính năng mới, nhận mô tả dự án dài hoặc chuẩn bị giao việc. Không dùng để sửa lỗi typo hoặc bug 1 dòng đã rõ nguyên nhân.
---

# Spec to Tasks

## Quy trình
1. Đọc `.agent/rules/00-project-context.md` và khảo sát cấu trúc repo liên quan (chỉ đọc, chưa sửa code).
2. Liệt kê các điểm mơ hồ có ảnh hưởng lớn đến kiến trúc, DB hoặc API; nêu giả định tạm thời hoặc hỏi người dùng nếu thiếu thông tin chặn luồng.
3. Chia công việc thành các task nhỏ độc lập (ưu tiên mỗi task hoàn thành trọn vẹn trong 1 nhánh). Với mỗi task, bắt buộc ghi đủ 6 mục:
   - **ID & Tên task**
   - **Nhánh / Role phụ trách** (Backend / Frontend / DB / QA / Docs)
   - **Phạm vi file được phép sửa (`allowed_paths`)** và vùng cấm chạm
   - **Phụ thuộc (Dependencies / Contract cần chốt trước)**
   - **Tiêu chí nghiệm thu (Acceptance Criteria)** đo lường được
   - **Lệnh kiểm thử xác nhận**
4. Nếu có nhiều task song song, xuất **Bảng ma trận xung đột** chỉ rõ các file dùng chung (route index, config, schema, `.env.example`) và chốt thứ tự thực hiện.
5. Lưu kết quả vào `docs/specs/{YYYY-MM-DD}-{slug}.md` nếu người dùng yêu cầu triển khai dài hạn.

## Ràng buộc
- Không viết code triển khai khi chưa hoàn thành bản chia task và được xác nhận.
