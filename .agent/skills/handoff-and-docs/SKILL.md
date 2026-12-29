---
name: handoff-and-docs
description: Tạo biên bản bàn giao ngữ cảnh giữa các phiên làm việc hoặc giữa nhiều agent/branch song song và cập nhật tài liệu dự án liên quan. Dùng khi kết thúc task, sắp chuyển nhánh, tạm dừng phiên làm việc dài hoặc chuẩn bị chuyển task sang trạng thái duyệt. Không dùng khi trả lời câu hỏi ngắn giữa chừng.
---

# Handoff & Project Docs

## Cấu trúc biên bản bàn giao (`docs/handoffs/{agent-hoac-nhanh}-{task-id}.md`)
Ghi ngắn gọn, chỉ nêu sự thật đã kiểm chứng từ Git/test log:
- **Context:** Task ID, Branch hiện tại, Base Commit (`git rev-parse --short HEAD`), Trạng thái (`IN_PROGRESS` / `BLOCKED` / `IN_REVIEW`).
- **Đã hoàn thành:** Tóm tắt thay đổi theo từng file chính.
- **Kết quả kiểm thử:** Lệnh đã chạy, exit code/số test pass/fail; ghi rõ phần **chưa test** nếu thiếu môi trường.
- **Rủi ro / Việc còn dở (Blockers):** Lỗi tồn đọng hoặc quyết định đang chờ chốt.
- **Cross-Branch Requests:** Thay đổi cần agent/nhánh khác thực hiện (tuyệt đối không tự sửa chéo).
- **Next Action:** 1–3 bước tiếp theo kèm lệnh cụ thể để người/agent kế tiếp vào việc ngay.

## Quy tắc cập nhật tài liệu dự án
- Chỉ cập nhật `README.md`, tài liệu setup hoặc API docs khi thay đổi thực sự ảnh hưởng đến cách chạy, biến môi trường hoặc hành vi giao tiếp của hệ thống.
- Mọi biến môi trường mới phải được ghi chú (giá trị mẫu) trong `.env.example`.
