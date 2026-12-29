---
name: code-review
description: Rà soát mã nguồn và git diff để tìm lỗi logic, thiếu xử lý biên, lệch hợp đồng API/DB, dư phạm vi task hoặc khó bảo trì. Dùng khi người dùng yêu cầu review code, kiểm tra PR/diff hoặc chạy quy trình trước merge. Không dùng khi chỉ cần giải thích khái niệm lập trình chung.
---

# Code Review

## Quy trình
1. Thu thập thay đổi bằng `git status --short` và `git diff` (hoặc `git diff main...HEAD`).
2. Đối chiếu phạm vi thay đổi với task hiện tại: đánh dấu ngay mọi file bị sửa ngoài phạm vi hoặc thay đổi không liên quan (formatting lan tràn, file rác, artifact build).
3. Kiểm tra theo 5 trục:
   - **Tính đúng đắn:** logic nghiệp vụ, race condition, edge case (null/rỗng/mảng lớn/timezone), xử lý lỗi không nuốt exception.
   - **Contract & tương thích:** có làm gãy API, schema, props hoặc test cũ không.
   - **An toàn dữ liệu & bảo mật cơ bản:** input validation, phân quyền, rò rỉ secret/log.
   - **Kiểm thử:** logic mới có test tương ứng và test có kiểm tra nhánh lỗi không.
   - **Độ sạch & bảo trì:** hàm quá dài, lặp logic không cần thiết, comment sai lệch với code.
4. Phân loại phát hiện theo 3 mức:
   - **Blocker (phải sửa trước merge):** bug sai logic, lỗi bảo mật, gãy test/contract, sửa ngoài vùng cấm.
   - **Warning (nên sửa):** thiếu test biên, hiệu năng kém rõ rệt, xử lý lỗi còn lỏng.
   - **Nit (tùy chọn):** đặt tên, tách hàm nhỏ, comment.
5. Mỗi mục bắt buộc ghi: `file:dòng` → vấn đề → tác động → hướng sửa cụ thể. Chốt verdict: `APPROVE` / `APPROVE_WITH_NITS` / `CHANGES_REQUESTED`.
