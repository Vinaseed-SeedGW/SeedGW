# Kế hoạch: SeedGW tối giản, chỉ phục vụ check-in của CBNV

Yêu cầu 09/12/2026: phần mềm đơn giản tối đa, chỉ để CBNV check-in. Bạn đồng ý hướng đề xuất cùng ngày, rồi bổ sung (bản 2, 09/12):

- Tab Tổng hợp có biểu đồ tròn, cột và biểu đồ sáng tạo có hiệu ứng công nghệ.
- Thay Hỗ trợ bằng cách báo lỗi có ghi nhận để đảm bảo quyền lợi người dùng, mỗi lỗi gửi email về địa chỉ bạn chỉ định; hoặc link Zalo tới bạn.
- Chốt: người quản lý thấy cả đơn vị mình và đơn vị con.
- Chốt: bỏ vai trò Quản lý, thay bằng **Quản trị đơn vị**: quản lý toàn bộ đơn vị mình, là cầu nối giữa nhân viên đơn vị và Quản trị hệ thống.

Tài liệu này chờ bạn duyệt trước khi sửa code. Sau khi duyệt, ghi thành quyết định 37 trong `DESIGN_BRIEF.md`, sửa IA, AGENTS (§1 Hub), TASKS (task A12).

## 1. Mục tiêu

Chỉ còn một vòng: **nhân viên check-in trên app; Quản trị đơn vị theo dõi, xuất báo cáo, lo tài khoản và báo lỗi của đơn vị; Quản trị hệ thống lo toàn bộ.**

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

Gần như chưa có dữ liệu thật ngoài tài khoản và điểm check-in, nên đổi vai trò, ẩn trang lúc này không ảnh hưởng ai. Hệ thống chưa gửi email nào: chưa có máy chủ gửi thư (SMTP), chưa có thư viện gửi email.

## 3. Vai trò: còn 3

| Vai trò | Phạm vi | Làm được |
|---|---|---|
| Nhân viên (`staff`) | Của mình | Check-in trên app, xem lượt của mình, đề xuất điểm mới, báo lỗi |
| **Quản trị đơn vị** (`operations`) | Đơn vị mình và đơn vị con | Như Nhân viên, thêm: xem check-in, Bản đồ, tab Tổng hợp, xuất Excel của đơn vị; tạo, sửa, khoá, đặt lại mật khẩu tài khoản trong đơn vị; duyệt điểm mới và toạ độ do nhân viên đơn vị gửi; nhận và xử lý báo lỗi của đơn vị, chuyển lên Quản trị hệ thống khi vượt quyền |
| Quản trị hệ thống (`admin`) | Toàn bộ | Như hiện nay: thêm Cơ cấu tổ chức, Tham số, danh sách và sửa, gộp, nhập Excel điểm check-in, Đồng ý dữ liệu, Nhật ký, Lỗi hệ thống |

- Bỏ vai trò Quản lý (`manager`) và Lãnh đạo đơn vị (`unit-leader`): chuyển 4 tài khoản thử sang Quản trị đơn vị, có nhật ký; vai trò không xoá, chỉ không gán ai và ẩn khỏi ô chọn vai trò.
- Quản trị đơn vị không gán được vai trò Quản trị hệ thống, không sửa tài khoản ngoài đơn vị (kiểm ở máy chủ).
- Bỏ quyền tạo, sửa điểm check-in trên web của Nhân viên (chỉ đề xuất từ app).
- **Mỗi đơn vị cần ít nhất một Quản trị đơn vị** thật. Bạn gửi danh sách 22 đơn vị kèm người phụ trách; đơn vị chưa có thì báo lỗi đi thẳng tới Quản trị hệ thống (cách T1 đang làm) và chỉ Quản trị hệ thống xem được Tổng hợp của đơn vị đó.

## 4. Web sau khi tối giản

### Menu

- Đăng nhập xong vào thẳng trang Check-in (`DEFAULT_LANDING_PATH`). `/hub` chuyển về trang Check-in. Không còn chia 2 bộ phận, Việc cần làm, tìm nhanh Ctrl+K.
- **Nhân viên**: Check-in (lượt của mình), Báo lỗi.
- **Quản trị đơn vị**: Check-in (Danh sách, Bản đồ, Tổng hợp), Tài khoản, Điểm mới và Duyệt toạ độ, Báo lỗi (hộp của đơn vị).
- **Quản trị hệ thống**: thêm Điểm check-in đủ tab, Cơ cấu tổ chức, Tham số, Đồng ý dữ liệu, Nhật ký, Lỗi hệ thống.

### Ẩn

| Trang hoặc phần | Cách xử lý |
|---|---|
| Dashboard `/dashboard`, `/kinh-doanh/dashboard`, Tổng quan `/tong-quan` | Chuyển về tab Tổng hợp |
| Báo cáo `/kinh-doanh/bao-cao` | Chuyển về tab Tổng hợp |
| Cần duyệt `/kinh-doanh/can-duyet` | Ẩn. Điểm mới duyệt ở Quản trị › Điểm check-in › Điểm mới |
| Chỉ tiêu `/kinh-doanh/chi-tieu` | Ẩn (`salesTargets: false`) |
| Thông báo `/thong-bao`, chuông | Ẩn (cờ mới `notifications`) |
| Vai trò và quyền, Vùng và tỉnh, Lịch vụ, Kết nối, Tính năng | Ẩn khỏi menu và chặn đường dẫn |
| Tham số không còn dùng (phê duyệt, chỉ tiêu, máy mới) | Thêm vào `HIDDEN_SETTING_KEYS` |

## 5. Tab Tổng hợp: biểu đồ và hiệu ứng

Trang `/kinh-doanh/check-in?tab=tong-hop`, lọc Từ ngày, Đến ngày và đơn vị như các trang hiện có. Quản trị đơn vị thấy đơn vị mình và đơn vị con, Quản trị hệ thống thấy tất cả. Mỗi biểu đồ trả lời một câu hỏi, bấm vào được để mở danh sách chi tiết.

| # | Biểu đồ | Câu hỏi | Hiệu ứng |
|---|---|---|---|
| 1 | Hàng 4 số chính: lượt check-in, người đã check-in trên tổng, km theo đường, lượt có cờ | Kỳ này thế nào | Số chạy từ 0 lên; so kỳ trước bằng biểu tượng tăng giảm và %, không dùng ký tự mũi tên |
| 2 | **Vòng tròn hôm nay**: đã check-in, chưa check-in, % ở giữa | Hôm nay ai đã đi thị trường | Vòng vẽ dần khi mở trang; bấm phần Chưa check-in mở danh sách người chưa |
| 3 | **Cột theo ngày** xếp chồng Điểm check-in, Điểm khác, kèm đường km | Ngày nào đi nhiều, đi ít | Cột mọc dần lần lượt; tự gộp theo tuần, tháng khi kỳ dài (như K4) |
| 4 | **Cột ngang theo đơn vị**: % nhân viên có check-in | Đơn vị nào đi đều (chỉ Quản trị hệ thống, hoặc khi đơn vị có đơn vị con) | Thanh chạy ra khi cuộn tới |
| 5 | **Lưới nhiệt giờ và thứ**: 6 ngày làm việc nhân 15 khung giờ từ 6 tới 20 giờ, ô đậm là nhiều lượt | Nhân viên thường check-in giờ nào | Ô hiện dần theo đường chéo; tự vẽ bằng SVG, không thêm thư viện |
| 6 | **Vòng tròn cờ nghi vấn** theo loại cờ | Lượt đáng ngờ thuộc loại gì | Vẽ dần; bấm mở các lượt có cờ ở tab Danh sách |
| 7 | **Bản đồ chấm** các lượt trong kỳ (Leaflet đang dùng), chấm gộp theo ô lưới khi thu nhỏ | Nhân viên phủ tới đâu | Lượt trong 15 phút gần nhất có chấm nhấp nháy |
| 8 | **Bảng xếp hạng nhân viên** có thanh ngang trong ô: lượt, ngày đi, km, cờ | Ai đi nhiều, ai cần nhắc | Thanh chạy ra; xuất Excel |

Chung cho cả tab:

- **Trực tiếp**: khi Đến ngày là hôm nay, tab tự làm mới 60 giây một lần (TanStack Query, đúng phần realtime AGENTS cho dùng), có chấm xanh nhịp và dòng "Cập nhật lúc hh:mm". Không tải lại cả trang.
- Màu chỉ dùng token biểu đồ có sẵn `--chart-1` tới `--chart-4` và các bậc xanh `--vs-green-*`; thêm token mới thì xin duyệt theo BRAND. Không nền tối, không phát sáng neon, không gradient ngoài token.
- Người dùng bật giảm chuyển động trên máy (`prefers-reduced-motion`) thì hiện ngay không chạy hiệu ứng. Hiệu ứng ngắn dưới 1 giây, chỉ chạy lần đầu, không lặp.
- Recharts tải bằng `next/dynamic`; mỗi khối có trạng thái đang tải dạng khung xương, trống, lỗi riêng; truy vấn chạy song song.
- Ở 375 px: các biểu đồ xếp một cột, lưới nhiệt cuộn ngang trong khung riêng (trang không cuộn ngang).

## 6. Báo lỗi thay cho Hỗ trợ

### Vì sao chọn báo lỗi có ghi nhận, Zalo chỉ là phụ

- Nhắn Zalo không để lại dấu trong hệ thống, người dùng không có gì để chứng minh đã báo; và link Zalo cá nhân lộ số điện thoại của bạn cho cả 300 người.
- Báo lỗi trong SeedGW có mã phiếu, giờ máy chủ, trạng thái, trả lời của quản trị: đó là bằng chứng bảo vệ người dùng.
- Dùng lại module Hỗ trợ đã làm và đã thử (T1 tới T6), chỉ rút gọn, không viết mới.

### Cách dùng

- **Nhân viên**: nút Báo lỗi ở tab Tôi trên app, ở menu và chân trang web. Form một màn: nội dung (bắt buộc), tối đa 3 ảnh, tự gắn trang hoặc màn đang mở, phiên bản app, thiết bị. Gửi xong nhận mã `HT-2026-xxxxx`. Mục **Lỗi tôi đã báo** hiện trạng thái và trả lời. Mất mạng trên app vẫn lưu, có mạng tự gửi, không trùng (đã có ở T3).
- **Quản trị đơn vị**: hộp Báo lỗi của đơn vị: nhận xử lý, trả lời, đổi trạng thái Đang xử lý, Đã xử lý; **Chuyển lên** Quản trị hệ thống khi lỗi phần mềm hoặc vượt quyền.
- **Quản trị hệ thống**: thấy mọi phiếu, xử lý phiếu được chuyển lên.
- Bỏ loại yêu cầu, mức độ, thời hạn theo giờ làm việc và trang Thống kê. Giữ tự đóng sau 7 ngày, xoá nội dung sau 18 tháng (T5). Nút nổi bỏ, thay bằng nút trong menu cho gọn.

### Email tự động

- Mỗi phiếu mới, và mỗi phiếu được chuyển lên, gửi một email tới **địa chỉ bạn chỉ định** (đặt ở Quản trị › Tham số, đổi được, nhiều địa chỉ cách nhau dấu phẩy).
- Nội dung: mã phiếu, người gửi, mã nhân viên, đơn vị, giờ, trang đang mở, nội dung (tối đa 500 ký tự), link mở phiếu. Ảnh không đính kèm, xem qua link. Không có mật khẩu, token.
- Gửi qua worker như yêu cầu tích hợp của dự án: hàng đợi, thử lại giãn dần 5 lần, không gửi trùng theo mã phiếu, ghi lịch sử gửi; lỗi gửi hiện ở Lỗi hệ thống. Email lỗi không chặn việc tạo phiếu.
- Cần thêm thư viện `nodemailer` (nhỏ, chuẩn của Node.js) và một tài khoản gửi thư.

### Link Zalo (tuỳ chọn)

Nếu bạn vẫn muốn, thêm dòng "Cần gấp: nhắn Zalo" dưới form Báo lỗi, mở `https://zalo.me/<số của bạn>`, đặt ở Tham số, để trống là ẩn. Đề xuất: để trống, chỉ bật cho Quản trị đơn vị nếu cần.

## 7. App

- **Hôm nay**: giữ khối Hành trình hôm nay (trạng thái ghi, km, nút Kết thúc ngày), nút Check-in lớn, Điểm gần nhất chưa ghé, Gửi lên máy chủ. Bỏ khối Cần duyệt và thẻ Chỉ tiêu. Quản trị đơn vị giữ dòng Điểm mới chờ duyệt dẫn lên web.
- **Lịch sử**: giữ nguyên.
- **Tôi**: giữ thông tin tài khoản, quyền vị trí, đồng ý, đăng xuất, chân trang. Mục Hỗ trợ đổi thành **Báo lỗi** và Lỗi tôi đã báo; bỏ mục Thông báo.
- Thông báo đẩy: chỉ còn báo cho người gửi khi phiếu lỗi được trả lời hoặc đổi trạng thái (đã có ở M7). Các nguồn khác đã tắt.
- Gửi bản cập nhật kênh thử nghiệm, giữ đường hầm đang dùng. App cũ chưa cập nhật gọi API đã tắt thì nhận lỗi tiếng Việt, không treo.

## 8. Các bước

| Bước | Việc | Ước tính |
|---|---|---|
| P0 | Bạn duyệt kế hoạch; ghi quyết định 37, sửa IA, AGENTS §1, TASKS | 0,5 buổi |
| P1 | Cờ ẩn, bỏ Hub, trang đích Check-in, menu theo 3 vai trò, chuyển hướng trang cũ, rút Tham số | 1 buổi |
| P2 | Vai trò 3: sửa `ROLE_PRESETS` Quản trị đơn vị, kiểm quyền tài khoản trong đơn vị, script chuyển 4 tài khoản thử có nhật ký | 0,5 buổi |
| P3 | Tab Tổng hợp: 8 khối biểu đồ, hiệu ứng, trực tiếp 60 giây, xuất Excel; Dashboard, Báo cáo chuyển về đây | 2 buổi |
| P4 | Báo lỗi: rút gọn Hỗ trợ trên web và app, email qua worker, tham số địa chỉ nhận, link Zalo tuỳ chọn | 1 buổi |
| P5 | App: rút Hôm nay, Tôi; xử lý API đã tắt | 0,5 buổi |
| P6 | `pnpm check`, thử trên bản sao dữ liệu với 3 vai trò ở 1440, 1024, 768, 375 px, thử gửi email thật; sao lưu, lên CDSV2, gửi bản cập nhật app | 0,5 buổi |

Cộng khoảng 6 buổi. Mỗi bước commit và đẩy `main` riêng. P3 và P4 làm song song được sau P1, P2.

**Xong khi**:

- Đăng nhập vào thẳng Check-in; menu đúng như mục 4 cho từng vai trò; không còn vai trò Quản lý, Lãnh đạo đơn vị được gán.
- Tab Tổng hợp đủ 8 khối, đúng phạm vi vai trò, tự làm mới khi xem hôm nay, không tràn ở 4 cỡ màn hình, tắt hiệu ứng khi máy bật giảm chuyển động.
- Gửi báo lỗi trên web và app ra mã phiếu; email tới địa chỉ chỉ định trong vài phút; Quản trị đơn vị trả lời, Chuyển lên được; người gửi thấy trạng thái.
- Mọi đường dẫn cũ chuyển hướng hoặc báo không tìm thấy; không xoá dữ liệu; bật lại một cờ là phần đó quay lại.

## 9. Cần bạn cung cấp hoặc chốt

| Việc | Ghi chú |
|---|---|
| Địa chỉ email nhận báo lỗi | Một hoặc nhiều địa chỉ |
| Tài khoản gửi email | Đề xuất: xin IT một hộp thư công ty, ví dụ `seedgw@vinaseed.com.vn`, kèm máy chủ SMTP, cổng, mật khẩu ứng dụng. Mật khẩu đặt thẳng vào `C:\SeedGW\config\seedgw.env` trên máy chủ, không gửi qua chat |
| Duyệt thư viện `nodemailer` | Cần để gửi email |
| Danh sách Quản trị đơn vị | Mỗi đơn vị một hoặc vài người, theo mã nhân viên |
| Link Zalo | Có bật không; nếu có, số Zalo nào |

## 10. Rủi ro

- Trang nghiệm thu (G2), hướng dẫn sử dụng (G3), kế hoạch đưa vào dùng (G4) đã soạn theo bản đầy đủ: phải sửa lại theo bản tối giản sau P6.
- Số task trên trang tiến độ sẽ đổi: Chỉ tiêu, Dashboard cũ, Hub tính là tạm ẩn, như phần FAST.
- AGENTS.md §1 ghi "luôn đi qua Hub": sửa ở P0, nếu không các lần làm sau sẽ dựng lại Hub.
- Chưa có tài khoản gửi email thì P4 vẫn làm được phần báo lỗi, email để chờ; phiếu vẫn ghi nhận đủ.
- Hiệu ứng nhiều dễ chậm trên máy yếu: giới hạn hiệu ứng ở lần mở đầu, đo lại thời gian tải tab Tổng hợp với dữ liệu giả lập một năm (cách đo của K1).
