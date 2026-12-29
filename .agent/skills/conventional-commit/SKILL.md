---
name: conventional-commit
description: Kiểm tra thay đổi đã stage và soạn commit message đúng chuẩn Conventional Commits (feat, fix, chore, ci, refactor, test, docs, perf, build, style). Dùng khi người dùng yêu cầu commit code, viết commit message hoặc dọn lịch sử Git. Không dùng khi người dùng chỉ muốn xem diff mà chưa có ý định commit.
---

# Conventional Commit

## Định dạng chuẩn
- **Scope chuẩn của dự án:** blog, cms, db, shared, seo, auth, media, agent, docs, repo (ví dụ: feat(blog): add 3 related posts section, fix(cms): enforce alt text on image upload).
`{type}({scope}): {mô tả ngắn ở thể mệnh lệnh, chữ thường, không dấu chấm cuối}`

Thêm `!` trước dấu `:` nếu có breaking change (ví dụ: `feat(api)!: change order status enum`) và giải thích ở footer `BREAKING CHANGE: ...`.

## Bảng chọn type
- `feat`: Thêm tính năng mới cho người dùng hoặc hệ thống
- `fix`: Sửa lỗi (bug)
- `refactor`: Tái cấu trúc code, không đổi hành vi bên ngoài
- `perf`: Tối ưu hiệu năng
- `test`: Thêm hoặc sửa test
- `docs`: Chỉ sửa tài liệu, README, comment hướng dẫn, handoff
- `style`: Định dạng code (khoảng trắng, prettier/lint) không đổi logic
- `build`: Thay đổi build system hoặc dependency (package.json, requirements, Dockerfile)
- `ci`: Thay đổi pipeline CI/CD (GitHub Actions, workflow YAML, script kiểm tra tự động)
- `chore`: Việc bảo trì lặt vặt không thuộc nhóm trên (cập nhật `.gitignore`, `.agent/`, config nội bộ)
- `revert`: Hoàn tác một commit trước đó

## Quy tắc kiểm tra trước khi commit
1. Mỗi commit chỉ đại diện cho **1 thay đổi logic nhất quán**; tách riêng nếu lẫn `feat` + `chore`/refactor lớn.
2. Không dùng mô tả mơ hồ như `update`, `fix bug`, `wip`, `changes`.
3. Kiểm tra không có `.env`, file khóa, file log tạm hoặc file ngoài phạm vi task trong `git diff --cached`.
4. Giữ tiêu đề ngắn gọn (thường dưới 72 ký tự); nếu cần giải thích "tại sao", viết ở phần body cách tiêu đề 1 dòng trống.
