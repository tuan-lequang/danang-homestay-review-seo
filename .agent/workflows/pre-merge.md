---
description: Cổng kiểm tra đầy đủ (Git, Typecheck, Lint, Test, Build, Secret, SEO & Review) trước khi xin duyệt merge về main.
---

1. Kiểm tra trạng thái Git: xác nhận đứng đúng nhánh làm việc (`agent/P01`, `agent/P02` hoặc `agent/P03`), không có conflict marker, không có file ngoài phạm vi `allowed_paths` trong `.agent/rules/02-git-and-multiagent.md`.
2. Chạy đầy đủ các lệnh kiểm tra trong `.agent/rules/00-project-context.md` và ghi lại kết quả thực tế (lệnh, exit code, số test pass/fail):
   - `pnpm run typecheck`
   - `pnpm run lint`
   - `pnpm run test`
   - `pnpm run build`
   - Nếu có thay đổi trong `packages/db/**`: chạy thêm `pnpm --filter @danang/db db:check`.
3. Chạy quét secret: `python .agent/skills/security-audit/scripts/scan_secrets.py`.
4. Chạy `/review` để rà soát Blocker về logic, phạm vi file, bảo mật và (nếu chạm `apps/blog/**` hoặc phần SEO của `apps/cms/**`) xác nhận không có mục `FAIL` trong `seo-blog-audit`.
5. Kết luận rõ 1 trong 2 trạng thái:
   - `READY_FOR_MERGE_REVIEW`: 0 Blocker, mọi kiểm tra bắt buộc đều pass.
   - `NOT_READY`: liệt kê từng lỗi chặn kèm file cần xử lý trước khi xin duyệt merge.
