# Rà bảo mật SeedGW (D6)

Rà ngày 25/11/2026 theo OWASP Top 10 bản 2021, thử truy cập chéo và rà lại ngày 02/12/2026. Ghi đúng những gì đã có, đã kiểm và chưa làm.

## Đã có

| Mục OWASP | Cách làm trong SeedGW | Kiểm bằng |
|---|---|---|
| A01 Kiểm soát truy cập | Mỗi trang gọi `requirePermission`, Server Action gọi `assertCan`, Route Handler cho app gọi `assertMobileCan`. Dữ liệu theo người và đơn vị đọc qua `getScopedDb()` với 17 model trong `SCOPED_MODELS`. | `pnpm check:scope` chặn query đọc thẳng `db.<model>` thiếu phạm vi; test quyền theo vai trò ở `packages/contracts/src/access.test.ts`; thử truy cập chéo bằng tài khoản thật 02/12 (mục dưới) |
| A02 Mã hoá | Mật khẩu băm argon2. Tài khoản FAST mã hoá AES-256-GCM bằng `INTEGRATION_SECRET_KEY`. HTTPS và HSTS (`max-age=31536000`) do IIS đặt trên CDSV2 (`deploy/windows-test/web.config`); bản Docker do Caddy đặt. | Đọc code `credentials.ts`, `packages/db/src/integration-settings.ts` |
| A03 Chèn mã | Prisma tham số hoá câu lệnh; câu lệnh SQL viết tay dùng tagged template. Mọi đầu vào validate bằng Zod ở máy chủ. React tự escape chữ hiển thị. | Đọc code, `pnpm typecheck` |
| A04 Thiết kế | Cảnh báo không chặn nghiệp vụ (check-in luôn ghi nhận, cờ nghi vấn chỉ để xem lại). Đăng nhập thay ghi rõ người thật. | Theo DESIGN_BRIEF |
| A05 Cấu hình | Header `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` đặt trong `next.config.ts`; bỏ `X-Powered-By` ở Next.js và IIS (02/12 tắt thêm `X-Powered-By: ARR/3.0` bằng `arrResponseHeader=false`, ghi vào `cau-hinh-iis.ps1`). Không trả stack trace ra ngoài. | `curl -I https://seedgw.vinaseed.com.vn/login` trên CDSV2 ngày 02/12: đủ 6 header, không còn `X-Powered-By` |
| A06 Thư viện có lỗ hổng | Rà `pnpm audit --prod`; nâng bản vá cùng đời cho `postcss` và `effect` bằng `overrides` trong `pnpm-workspace.yaml`. | `pnpm audit --prod`: 25/11 từ 9 còn 4; 02/12 lên 10 do có thông báo mới, thêm bản vá cùng đời cho `cross-spawn`, `ws`, `terser`, `node-forge`, còn 5 |
| A07 Xác thực | Khoá tài khoản 5 phút khi sai 10 lần trong 15 phút. Mới thêm: chặn theo IP khi sai 30 lần trong 15 phút (Redis), áp cho cả web và app. Mật khẩu tạm phải đổi lần đầu. Token app thu hồi khi khoá thiết bị. | Đọc code `credentials.ts`, `login-rate-limit.ts` |
| A08 Toàn vẹn dữ liệu | Check-in idempotent theo `clientId`; giờ trên ảnh theo giờ máy chủ. | Test check-in |
| A09 Nhật ký | `AuditLog` cho mọi thao tác tạo, sửa, xoá, duyệt, có IP. | Trang Quản trị › Nhật ký |
| A10 SSRF | Máy chủ chỉ gọi địa chỉ cố định trong biến môi trường (FAST, Vietmap, OSRM, kho ảnh), không gọi URL người dùng nhập. | Đọc code `integrations/` |

## Còn lại, chưa xử lý

| Việc | Lý do chưa làm | Đề xuất |
|---|---|---|
| 5 lỗ hổng thư viện gián tiếp (rà 02/12): `deepmerge-ts` mức cao (qua Prisma), `uuid` (qua exceljs), `minimatch` 2 mục (qua typescript-eslint), `glob` (qua công cụ Expo) | Bản vá đổi đời phiên bản, có thể làm hỏng exceljs và Prisma. Phần lớn chỉ dùng lúc build, không nhận dữ liệu từ người dùng. | Nâng khi Next.js, Prisma, exceljs ra bản mới; rà lại mỗi tháng |
| CSP còn `'unsafe-inline'` cho script | Next.js chèn script nội tuyến khi dựng trang; dùng nonce thì mọi trang phải dựng động. | Cân nhắc khi lên máy chủ IT |
| Giới hạn tần suất các API khác của app | Chưa thấy cần ở 300 người dùng; thử tải D5 (01/12, 02/12) 0 lỗi ở khoảng 220 đến 268 req/s. | Xem lại nếu có lạm dụng |
| 871 đại lý có Đơn vị phụ trách khác đơn vị của Nhân viên phụ trách (gán cũ từ hệ thống cũ) | Đúng quy tắc K7b: Lãnh đạo, Quản trị của đơn vị phụ trách xem được đại lý đó dù nhân viên ở đơn vị khác. Không phải lỗ, nhưng dễ làm người dùng bất ngờ. | Rà lại khi làm sạch dữ liệu đại lý, sửa dần ở Quản trị › Đại lý |
| Ghi lỗi tự động | Chốt 25/11 tự ghi vào CSDL (F9). | Làm ở đợt hạ tầng |

## Thử truy cập chéo bằng tài khoản thật (02/12/2026)

Script `scripts/thu-truy-cap-cheo.mjs`, chạy trên bản web đang dùng (`f12548f`) ở cổng riêng 127.0.0.1:3099, nối CSDL tạm `seedgw_d6` khôi phục từ bản sao lưu CSDL thật sáng 02/12, Redis db 2. Không đụng dữ liệu thật; thử xong đã xoá CSDL tạm, Redis db 2 và mật khẩu thử.

Tài khoản thử, mật khẩu thử sinh ngẫu nhiên chỉ có trong CSDL tạm:

| Vai trò | Tài khoản | Phạm vi |
|---|---|---|
| Nhân viên đơn vị A (CN Ba Vì NSC) | NSC00172 | OWN |
| Nhân viên đơn vị B (CN Thái Bình NSC) | NSC00171 | OWN |
| Quản lý nhóm có NSC00172 | D6QLA (tạo mới) | TEAM |
| Lãnh đạo đơn vị A | D6LDA (tạo mới) | ORG_UNIT_TREE |
| Quản trị đơn vị A | D6QTA (tạo mới) | ORG_UNIT_TREE |
| Quản trị hệ thống (đối chứng) | ADMIN | ALL |

Dữ liệu thử tạo qua API app cho mỗi nhân viên: đồng ý vị trí (giấy xác nhận), check-in đại lý, check-in khách hàng, check-in kèm đề xuất đại lý mới, yêu cầu hỗ trợ, đăng ký chỉ tiêu (phiếu CT), đăng ký tuyến (phiếu TV); khách hàng thêm bằng SQL.

Mỗi tài khoản phía A mở dữ liệu phía B và ngược lại:
- 9 trang web: đại lý (Kinh doanh, Quản trị), khách hàng, tuyến, phiếu tuyến, phiếu chỉ tiêu, hỗ trợ (xử lý), giấy xác nhận đồng ý, tài khoản.
- 4 API app đọc: phiếu duyệt (2 loại), hỗ trợ, ảnh check-in.
- 5 API app ghi: trả lời hỗ trợ, mở lại hỗ trợ, duyệt phiếu tuyến, rút phiếu chỉ tiêu, từ chối đề xuất đại lý mới.

Kết quả: **90 lượt chéo, 90 bị chặn** (404, 403 hoặc chuyển về `/403`), 0 lượt lọt, không lượt ghi chéo nào thành công. Đối chứng: chủ dữ liệu và Quản trị hệ thống mở được mọi trang có quyền; nhân viên không có quyền trang quản trị và trang Cần duyệt thì về `/403` đúng thiết kế. Cùng phía A: Quản lý, Lãnh đạo đơn vị mở được đại lý, khách hàng, tuyến, phiếu của nhân viên mình; Quản trị đơn vị mở được thêm tài khoản, hỗ trợ, giấy đồng ý trong đơn vị.

Lần chạy đầu báo 3 lượt lọt ở trang đại lý: đại lý thử của NSC00171 có Đơn vị phụ trách là CN Ba Vì (gán cũ), nên Lãnh đạo, Quản trị đơn vị Ba Vì xem được, đúng quy tắc K7b. Đổi sang đại lý cùng đơn vị với nhân viên thì đạt; script ghi chú cách chọn đại lý.

Rà code thêm phần không thử được bằng HTTP:
- Ảnh check-in (đọc, tải lên) chỉ cho chính chủ (`readMyCheckInPhoto`, `saveCheckInPhoto`); tệp hỗ trợ kiểm quyền theo yêu cầu chứa tệp (`readSupportAttachment`). Dữ liệu thử không có tệp thật nên lượt HTTP chỉ ra 404.
- Server Action ghi theo mã: sửa tài khoản, khoá, đặt mật khẩu, khoá thiết bị, đăng nhập thay, sửa khách hàng, gỡ chỉ tiêu được giao đều tìm đối tượng qua `getScopedDb()` trước khi ghi; giao chỉ tiêu, đổi Trưởng đơn vị kiểm danh sách đơn vị, nhân viên trong phạm vi; duyệt phiếu, đề xuất đại lý, toạ độ chỉ cho người đang được giao duyệt hoặc duyệt thay (`sales.approval.override`, chỉ Quản trị hệ thống); sửa Cơ cấu tổ chức cần `admin.org-unit.manage`, chỉ Quản trị hệ thống.

Chạy lại khi thêm trang `[id]` hoặc API có mã đối tượng: dựng CSDL tạm, chạy `tao-du-lieu`, lấy mã ra tệp JSON theo mẫu cuối script, rồi `kiem-tra`.
