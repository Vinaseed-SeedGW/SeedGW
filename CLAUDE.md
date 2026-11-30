@AGENTS.md

# Cách làm việc

Claude xây dựng toàn bộ Backend, Frontend và app điện thoại.

## Thứ tự

1. Đọc task trong `.design/seedgw/TASKS.md`, phần liên quan ở `DESIGN_BRIEF.md`, trang tương ứng ở `INFORMATION_ARCHITECTURE.md` và `BRAND.md`.
2. Làm theo `AGENTS.md` §5 và khuôn trong `docs/MAU_CODE.md`.
3. Đối chiếu giao diện với `.design/seedgw/brand/demo-giao-dien.html`.
4. Chạy `pnpm check`, chạy thử luồng chính, rồi báo đúng những gì đã và chưa kiểm tra.

## Yêu cầu riêng

- Migration có thay đổi phá dữ liệu phải hỏi người dùng trước.
- Tích hợp FAST, Zalo, Mattermost gửi qua worker, có retry, idempotency và log. Luồng đơn hàng sang FAST ghi `SyncOutbox` cùng transaction với đổi trạng thái.
- Check-in luôn được ghi nhận, idempotent theo `clientId`, cờ nghi vấn không được chặn.
- Cảnh báo tồn kho và công nợ không được chặn tạo đơn.
- Không thêm thư viện lớn, màu ngoài token, font hoặc weight khác khi chưa được duyệt.
- Không tự chế dữ liệu giả trong component.

## Đồng bộ GitHub (làm từ nhiều máy)

Người dùng làm dự án trên nhiều máy, đã cho phép Claude tự đẩy lên GitHub. Quy trình đầy đủ ở `docs/TEST_VA_PRODUCTION.md` mục "Đồng bộ GitHub giữa nhiều máy".

- Xong mỗi bước có ý nghĩa thì commit và đẩy ngay nhánh đang làm (`git push -u origin <nhanh>`), kể cả việc còn dở, để máy khác làm tiếp được.
- Merge vào `main` (sau khi `pnpm check` đạt) thì đẩy `main` ngay. Đưa sang `production` vẫn theo đúng quy trình Test và Production.
- Không dùng `--force`, không commit `.env` hay khoá bí mật.
- Hook trong `.claude/settings.json` chạy `scripts/git-dong-bo.sh`: mở phiên thì kéo bản mới về, xong mỗi lượt thì đẩy commit còn sót. Hook báo lệch nhánh (cả máy này và GitHub cùng có commit mới) thì trộn bằng `git pull --no-rebase`, giải xung đột, chạy `pnpm check`, rồi báo người dùng; không tự chọn bỏ thay đổi của bên nào.
