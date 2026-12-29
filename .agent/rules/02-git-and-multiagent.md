---
description: Quy tắc làm việc song song trên nhiều nhánh/worktree và phân vùng sở hữu file cho dự án Da Nang Homestay Review.
---

# Multi-Agent & Git Discipline

## 1. Tách biệt nhánh và worktree
- Mỗi agent chỉ làm việc trên đúng nhánh và worktree được giao (`agent/P01`, `agent/P02`, `agent/P03`).
- Trước khi sửa file hoặc chạy lệnh Git, kiểm tra `git branch --show-current` và `git status --short` để xác nhận đang đứng đúng nhánh.
- Nếu gặp lỗi Git `dubious ownership` trên Windows khi thao tác chéo thư mục/worktree, không tự tắt kiểm tra toàn cục; báo lại đường dẫn repo để người dùng thêm `git config --global --add safe.directory {path}`.

## 2. Bản đồ sở hữu file (File Ownership — Bắt buộc tuân thủ)
- **`agent/P01` (Core, DB & Shared):** chỉ sửa trong `packages/db/**`, `packages/shared/**`, `package.json`, `pnpm-workspace.yaml`, `.agent/**`, `docs/specs/**`. Không sửa giao diện trong `apps/blog/**` và `apps/cms/**` khi P02/P03 đang chạy.
- **`agent/P02` (Public SEO Blog):** chỉ sửa trong `apps/blog/**`. Tuyệt đối không sửa `packages/db/**`, `packages/shared/**`, `apps/cms/**`.
- **`agent/P03` (Admin CMS):** chỉ sửa trong `apps/cms/**`. Tuyệt đối không sửa `packages/db/**`, `packages/shared/**`, `apps/blog/**`.
- Nếu `P02` hoặc `P03` cần thêm cột DB, đổi query dùng chung hoặc sửa Zod schema: ghi yêu cầu vào mục **Cross-Branch Requests** trong file `/handoff` để `P01` thực hiện và merge về `main` trước, không tự sửa chéo gây conflict.

## 3. Quyền Push và Merge
- Coi nhánh `main` là nhánh bảo vệ: không commit trực tiếp, không force-push, không tự merge sang `main`.
- Nếu token/PAT của agent là loại chỉ đọc (gặp HTTP 403 khi push), giữ commit sạch ở local, xuất báo cáo và chuyển trạng thái để người dùng duyệt push/merge.
- Mọi task hoàn tất dừng ở trạng thái `IN_REVIEW`, kèm log `/pre-merge` và biên bản `/handoff` trước khi xin duyệt `MERGE_TO_MAIN`.
