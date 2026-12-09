# Kế hoạch: SeedGW tối giản, chỉ phục vụ check-in của CBNV

Yêu cầu 09/12/2026: phần mềm đơn giản tối đa, chỉ để CBNV check-in. Bạn đồng ý hướng đề xuất cùng ngày. Tài liệu này chờ bạn duyệt trước khi sửa code. Sau khi duyệt, ghi thành quyết định 37 trong `DESIGN_BRIEF.md`, sửa IA, AGENTS (§1 Hub), TASKS (task A12).

## 1. Mục tiêu

Chỉ còn một vòng: **nhân viên check-in trên app, quản lý xem và xuất báo cáo trên web, quản trị lo tài khoản và điểm check-in.**

Nguyên tắc như A11:

- Ẩn bằng cờ trong `packages/contracts/src/features.ts`, code và dữ liệu giữ nguyên, bật lại được.
- Không migration phá dữ liệu. Không xoá bảng, không xoá tài khoản, không xoá vai trò.
- Đường dẫn cũ không báo lỗi: trang gộp thì chuyển về trang mới, trang ẩn thì báo không tìm thấy như A11.

## 2. Hiện trạng trên CDSV2 (đọc 09/12)

| | Số |
|---|---|
| Tài khoản Nhân viên kinh doanh | 292 |
| Quản lý, Lãnh đạo đơn vị, Quản trị đơn vị | 2 mỗi vai trò, đều là tài khoản thử (QL001, LD001, QT001...) |
| Quản trị hệ thống | 1 (ADMIN) |
| Lượt check-in | 15, đều là thử |
| Yêu cầu Hỗ trợ | 2, thử |
| Đề xuất điểm mới | 6 |

Gần như chưa có dữ liệu thật ngoài tài khoản và điểm check-in, nên đổi vai trò, ẩn trang lúc này không ảnh hưởng ai.

## 3. Web sau khi tối giản

### Giữ và gộp

| Trang | Ai thấy | Nội dung |
|---|---|---|
| Check-in `/kinh-doanh/check-in` | Mọi người, theo phạm vi | Tab **Danh sách**, **Bản đồ** (như hiện nay), tab mới **Tổng hợp** `?tab=tong-hop`. Xuất Excel mẫu cự ly giữ nguyên |
| Tab Tổng hợp | Quản lý, Quản trị | Lượt check-in, số người đã và chưa check-in hôm nay (có danh sách người chưa), km theo đường, lượt có cờ nghi vấn; bảng theo nhân viên (lượt, số ngày đi, km, cờ) có xuất Excel. Lấy từ khối Kỷ luật check-in của Dashboard và Báo cáo theo nhân viên đang có |
| Quản trị › Điểm check-in | Quản trị | Giữ tab Danh sách, Điểm mới, Duyệt toạ độ, Điểm trùng |
| Quản trị › Tài khoản, Cơ cấu tổ chức | Quản trị | Giữ |
| Quản trị › Tham số | Quản trị | Chỉ còn tham số check-in: bán kính, ghi hành trình và km GPS, ngưỡng đi nhanh bất thường |
| Quản trị › Đồng ý dữ liệu, Nhật ký, Lỗi hệ thống | Quản trị | Giữ (luật và vận hành) |
| Đồng ý của tôi, Giấy xác nhận, Kiểm chứng | Mọi người | Giữ (Luật 91/2025) |

### Bỏ Hub

- Đăng nhập xong vào thẳng trang Check-in (`DEFAULT_LANDING_PATH`). `/hub` chuyển về trang Check-in.
- Menu một cột: **Check-in**, và với Quản trị thêm nhóm **Quản trị** gồm các trang ở bảng trên. Không còn chia 2 bộ phận, không còn Việc cần làm, tìm nhanh Ctrl+K.
- Đầu trang giữ logo, tên người, đăng xuất. Chân trang giữ `AppFooter`, thêm dòng liên hệ Phòng ĐMST&CĐS thay cho Hỗ trợ.

### Ẩn

| Trang hoặc phần | Cách xử lý |
|---|---|
| Dashboard `/dashboard`, `/kinh-doanh/dashboard`, Tổng quan `/tong-quan` | Chuyển về tab Tổng hợp |
| Báo cáo `/kinh-doanh/bao-cao` | Chuyển về tab Tổng hợp |
| Cần duyệt `/kinh-doanh/can-duyet` | Ẩn. Điểm mới duyệt ở Quản trị › Điểm check-in › Điểm mới |
| Chỉ tiêu `/kinh-doanh/chi-tieu` | Ẩn (`salesTargets: false`) |
| Hỗ trợ: nút nổi, `/quan-tri/ho-tro` | Ẩn (cờ mới `support`) |
| Thông báo `/thong-bao`, chuông | Ẩn (cờ mới `notifications`) |
| Vai trò và quyền, Vùng và tỉnh, Lịch vụ, Kết nối, Tính năng | Ẩn khỏi menu và chặn đường dẫn |
| Tham số không còn dùng (Hỗ trợ, phê duyệt, chỉ tiêu, máy mới) | Thêm vào `HIDDEN_SETTING_KEYS` |

Worker: tắt job nhắc và bảo trì Hỗ trợ khi cờ tắt. Job FAST đã tự bỏ qua. Giữ job km, địa chỉ, cờ, toạ độ điểm, bảng gộp lượt ghé, dọn điểm GPS.

## 4. Vai trò: từ 5 xuống 3

| Vai trò | Phạm vi | Quyền |
|---|---|---|
| Nhân viên (`staff`) | Của mình | Check-in, xem lượt của mình, đề xuất điểm mới |
| Quản lý | Đơn vị mình và đơn vị con | Như Nhân viên, thêm xem check-in và tab Tổng hợp của đơn vị, xuất Excel |
| Quản trị hệ thống (`admin`) | Toàn bộ | Như hiện nay |

- Giữ mã vai trò `manager`, đổi phạm vi sang đơn vị và đơn vị con, bỏ quyền tuyến, chỉ tiêu, phê duyệt, khách hàng.
- Chuyển 2 tài khoản Lãnh đạo đơn vị và 2 tài khoản Quản trị đơn vị (đều là thử) sang Quản lý. Vai trò `unit-leader`, `operations` không xoá, chỉ không gán ai và ẩn khỏi ô chọn vai trò.
- Bỏ quyền tạo, sửa điểm check-in của Nhân viên, Quản lý trên web (chỉ đề xuất từ app). Quản trị duyệt điểm mới.
- Có nhật ký cho mỗi tài khoản đổi vai trò. Sao lưu trước.

## 5. App

- **Hôm nay**: giữ khối Hành trình hôm nay (trạng thái ghi, km, nút Kết thúc ngày), nút Check-in lớn, Điểm gần nhất chưa ghé, Gửi lên máy chủ. Bỏ khối Cần duyệt và thẻ Chỉ tiêu.
- **Lịch sử**: giữ nguyên.
- **Tôi**: giữ thông tin tài khoản, quyền vị trí, đồng ý, đăng xuất, chân trang. Bỏ mục Hỗ trợ và Thông báo; thêm dòng liên hệ Phòng ĐMST&CĐS.
- Màn Cần duyệt, Hỗ trợ không mở được nữa. Thông báo đẩy: không gửi gì mới vì các nguồn đã tắt; giữ mã máy để bật lại sau.
- Gửi bản cập nhật kênh thử nghiệm, giữ đường hầm đang dùng. App cũ chưa cập nhật gọi API đã tắt thì nhận lỗi tiếng Việt, không treo.

## 6. Các bước

| Bước | Việc | Ước tính |
|---|---|---|
| P0 | Bạn duyệt kế hoạch; ghi quyết định 37, sửa IA, AGENTS §1, TASKS | 0,5 buổi |
| P1 | Cờ `support`, `notifications`, `salesTargets: false`; bỏ Hub, trang đích Check-in; menu một cột; chuyển hướng trang cũ; rút Tham số | 1 buổi |
| P2 | Tab Tổng hợp ở trang Check-in, có xuất Excel; Dashboard, Báo cáo chuyển về đây | 1 buổi |
| P3 | Vai trò 3: sửa `ROLE_PRESETS`, script đổi vai trò tài khoản thử có nhật ký | 0,5 buổi |
| P4 | App: rút Hôm nay, Tôi; xử lý API đã tắt | 0,5 buổi |
| P5 | `pnpm check`, thử trên bản sao dữ liệu với 3 vai trò ở 1440, 1024, 768, 375 px; sao lưu, lên CDSV2, gửi bản cập nhật app | 0,5 buổi |

Cộng khoảng 4 buổi. Mỗi bước commit và đẩy `main` riêng.

**Xong khi**:

- Đăng nhập vào thẳng Check-in; menu Nhân viên chỉ có Check-in, Quản lý thêm tab Tổng hợp, Quản trị thêm nhóm Quản trị 7 mục.
- Mọi đường dẫn cũ chuyển hướng hoặc báo không tìm thấy, không trang nào lỗi.
- App còn Hôm nay, Lịch sử, Tôi không có Cần duyệt, Chỉ tiêu, Hỗ trợ, Thông báo; check-in, mất mạng, gửi lại vẫn như cũ.
- Không xoá dữ liệu; bật lại một cờ là trang đó quay lại.

## 7. Cần bạn chốt

| Câu hỏi | Đề xuất của tôi |
|---|---|
| Quản lý thấy cả đơn vị hay chỉ nhân viên cấp dưới trực tiếp? | **Cả đơn vị và đơn vị con.** Không phải khai Quản lý trực tiếp cho 292 người |
| Điểm mới: giữ đề xuất từ app, Quản trị duyệt; hay bỏ hẳn, nhân viên check-in Điểm khác ghi tên? | **Giữ đề xuất, Quản trị duyệt**, để danh sách điểm gần ngày càng đủ |
| Quản trị đơn vị: bỏ, mọi việc quản trị do Quản trị hệ thống làm? | **Bỏ.** 300 người, một đầu mối quản trị là đủ |
| Hỗ trợ: bỏ, thay bằng dòng liên hệ? | **Bỏ.** Hiện chỉ có 2 yêu cầu thử |

## 8. Rủi ro

- Trang nghiệm thu (G2), hướng dẫn sử dụng (G3), kế hoạch đưa vào dùng (G4) đã soạn theo bản đầy đủ: phải sửa lại theo bản tối giản sau P5.
- Số task trên trang tiến độ sẽ đổi: các task Hỗ trợ, Chỉ tiêu, Dashboard tính là tạm ẩn, như phần FAST.
- AGENTS.md §1 ghi "luôn đi qua Hub": sửa ở P0, nếu không các lần làm sau sẽ dựng lại Hub.
