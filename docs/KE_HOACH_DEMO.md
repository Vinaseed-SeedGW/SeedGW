# Kế hoạch demo SeedGW

Bản 02/12/2026 (bản đầu 01/12), thay cho kịch bản 27/11 trong `TASKS.md` (buổi 27/11 đã huỷ). Ngày demo chưa chốt, trong tài liệu gọi là **ngày D**.

Máy chủ dùng để demo: **CDSV2** `https://seedgw.vinaseed.com.vn`, bản `e602a07` triển khai 02/12 lúc 14:53. Kiểm 02/12 lúc 15:48: `/api/health` trả `ok`, 5 dịch vụ `seedgw-*` đang chạy, máy 8 vCPU, RAM trống 7,1 trên 16 GB, khởi động lại lần cuối 01/12 lúc 17:31 (sau khi nâng cấu hình). App trên điện thoại vào máy chủ qua **đường hầm Cloudflare tạm** chạy từ 02/12 lúc 10:01, vì tên miền chưa có DNS công khai.

### Thay đổi so với bản 01/12

- Máy chủ nâng 8 vCPU, 16 GB và thử tải lại 02/12: khoảng 220 lượt gọi mỗi giây, không lỗi (`docs/HIEU_NANG.md` mục 3.3). R4 hạ xuống Thấp.
- CDSV2 đã chạy bản có D5, D7, M13, K4 (độ phủ theo vùng), K6 (khối Điều hành trên Dashboard), S1 (khách hàng), F1 (Ghi nhớ đăng nhập). M9 đã xử lý.
- App đã thử trên điện thoại thật 02/12: 6 màn chính trên Android và iPhone ở cỡ chữ lớn nhất, check-in loại Khách hàng trên iPhone, đổi tài khoản ADMIN sang KD001 trên cùng máy, lượt lên máy chủ đúng người. M1, M2, M8 hạ mức.
- Điện thoại đã vào được máy chủ (qua đường hầm), nên **đi thị trường lấy dữ liệu (D1) bắt đầu được ngay**, không phải chờ IT. Rủi ro mới: đường hầm đổi địa chỉ mỗi lần máy chủ khởi động lại (R1, R5).
- Thêm vào kịch bản: check-in Khách hàng, hồ sơ khách hàng, độ phủ theo vùng, khối Điều hành. Thêm lỗi tiềm ẩn: Ghi nhớ đăng nhập, khách hàng thử KH00001, máy dùng chung tài khoản.
- Đã đếm dữ liệu trên CDSV2 (bảng Dữ liệu trên CDSV2 ở đầu tài liệu): gần như trống. **Kịch bản hiện tại chưa chạy được ở bước 2a, 2b, 3, 6, 7** nếu không chuẩn bị dữ liệu trước.

### Dữ liệu trên CDSV2 lúc 15:57 ngày 02/12 (đọc thẳng CSDL, chỉ đọc)

| Mục | Số liệu | Ảnh hưởng tới demo |
|---|---|---|
| Lượt check-in | **6** (ADMIN 4, KD001 2; ngày 01/12 và 02/12; 0 lượt tại đại lý, 2 lượt Khách hàng), 469 điểm GPS | Dashboard, Bản đồ, Báo cáo gần như trống (D1) |
| Đại lý đang hoạt động | 15.736 (70 ngừng hoạt động), **0 đại lý có toạ độ**, 0 đại lý đã được ghé | Đại lý gần tôi không ra đại lý nào ở bất kỳ đâu (D5); độ phủ, đại lý quá mốc đều 0 |
| Đại lý giao cho KD001 | **0** lúc đếm. KD001 ở đơn vị gốc VINASEED; 117 đại lý của đơn vị này gần như toàn đại lý thử của hệ thống cũ. 16:30 đã gán tạm 3 đại lý thật (D7) | Đã xử lý ở D7 |
| Tuyến, chỉ tiêu giao, phiếu duyệt | **0**, 0, 0 | Dòng chỉ tiêu và tuyến hôm nay trên app trống; Cần duyệt trống (D8) |
| Lịch vụ, tỉnh phụ trách của đơn vị | **0 vụ, 0 tỉnh phụ trách** lúc đếm; 34 tỉnh đã gắn vùng. 16:37 đã nạp tỉnh phụ trách (D9) | Dashboard không chọn được Vụ; lọc Ngoài địa bàn và gợi ý đơn vị khi duyệt đại lý mới không có tác dụng (D9). Dữ liệu này mới nạp ở máy chủ thử cũ |
| Người duyệt đề xuất của KD001 | Quản lý trực tiếp QL001, đơn vị bật Có cấp Quản lý, Trưởng đơn vị LD001 | Bước 4 đúng như kịch bản: đề xuất tới QL001 |
| Khách hàng | 1: KH00001 THỬ, giao KD001, đã có toạ độ | Bước 2c dùng được |
| Đề xuất đại lý | 4 đã duyệt, 1 trùng, đều từ web (dữ liệu thử 30/11) | Không ảnh hưởng |
| Hỗ trợ, lỗi hệ thống | 1 yêu cầu Đã xong; 0 lỗi chưa xử lý | Màn hình gọn |
| Thông báo đẩy | 1 máy đã đăng ký trong 2 tài khoản KD001, QL001 | Chuông web vẫn chạy; thông báo đẩy chỉ tới 1 máy |

## 1. Mục tiêu buổi demo

Người xem thấy trọn **một vòng làm việc thật**: nhân viên check-in ngoài thị trường trên app, quản lý thấy ngay trên web (ảnh, bản đồ, dashboard), duyệt đại lý mới, giao chỉ tiêu, nhận hỗ trợ. Mọi số liệu có bằng chứng, có phân quyền, tuân thủ luật dữ liệu cá nhân.

Ba câu cần người xem nhớ sau buổi:

1. **Check-in không gian lận được dễ dàng**: giờ máy chủ in lên ảnh, địa chỉ, vết GPS, cờ nghi vấn.
2. **Quản lý nhìn một màn hình là biết thị trường**: độ phủ đại lý, đại lý quá lâu chưa ghé, nhân viên chưa đi.
3. **Sẵn sàng dùng thật**: 15.802 đại lý, 291 nhân viên đã nhập, máy chủ công ty, chờ IT mở mạng và FAST cấp API.

## 2. Tính năng nổi bật sẽ thao tác

Xếp theo mức gây ấn tượng. Cột "Thao tác" là việc bấm trực tiếp trước người xem.

| # | Tính năng | Điểm ăn tiền | Thao tác trong buổi |
|---|---|---|---|
| 1 | Check-in có bằng chứng (M2, M4) | Ảnh in giờ máy chủ và địa chỉ, chỉnh giờ điện thoại cũng không đổi được; Đại lý gần tôi | Chụp check-in tại một đại lý gần phòng họp |
| 2 | Check-in khi mất mạng | Bật chế độ máy bay vẫn check-in, có mạng tự gửi, không bị trùng | Bật máy bay, check-in, tắt máy bay, xem web nhận |
| 3 | Đề xuất đại lý mới từ app, duyệt một bước (M10, M10b) | Nhân viên gặp đại lý chưa có trong danh mục thì tick "Đây là đại lý mới", quản lý duyệt trên web | Đề xuất trong lúc check-in, QL001 duyệt, KD001 nhận thông báo |
| 4 | Bản đồ hành trình (V2b) | Vết GPS trong ngày, đoạn đứt nét đứt, điểm check-in đánh số có ảnh, đường nối khi xa đại lý | Mở tab Bản đồ của nhân viên vừa check-in |
| 5 | Cờ nghi vấn không chặn (M4, M5) | Xa đại lý (bắt nhập lý do), di chuyển nhanh bất thường trên 120 km/h, máy root | Chỉ ra cờ trên Báo cáo check-in và Dashboard |
| 6 | Dashboard ngay trên Hub (K0 tới K8, D3) | Độ phủ theo cấp, đơn vị và vùng, đại lý quá mốc chưa ghé, kỷ luật check-in, xếp hạng nhân viên, lọc Từ ngày Đến ngày, Vùng; khối Điều hành cho Lãnh đạo: Cần chú ý, So sánh đơn vị, hỗ trợ quá hạn | Đổi khoảng ngày, lọc vùng, bấm sang danh sách đại lý quá mốc; mở Cần chú ý |
| 6b | Khách hàng nông dân, hợp tác xã (S1) | Check-in loại Khách hàng chọn từ danh sách của mình, lần đầu lấy toạ độ khách; hồ sơ có cây trồng, diện tích, đại lý hay mua, các lần viếng thăm | Check-in Khách hàng trên app, mở hồ sơ khách trên web thấy lượt vừa làm |
| 7 | Danh mục đại lý sạch (A7, A7b, A7c, M10c) | 15.802 đại lý, 34 tỉnh mới, 3.321 xã phường, tìm không dấu, gộp trùng, sửa số điện thoại sai | Tìm "dai ly" không dấu, mở tab Đại lý trùng, Thêm đại lý có chọn xã |
| 8 | Phân quyền 5 vai trò và phạm vi dữ liệu (F3, F3b) | Cùng một trang, mỗi người chỉ thấy dữ liệu của mình hoặc đơn vị mình; Ctrl K tìm đúng phạm vi | So Dashboard của KD001 và LD001; Ctrl K bằng KD001 không ra tài khoản |
| 9 | Tuyến, Chỉ tiêu, phê duyệt nhiều cấp (S8, K3, A10b) | Giao chỉ tiêu cho đơn vị, nhân viên; tuyến đi Quản lý rồi Lãnh đạo duyệt; trả lại kèm lý do | Mở Giao chỉ tiêu, Cần duyệt, duyệt một phiếu |
| 10 | Hỗ trợ tức thì (T1 tới T6) | Nút nổi trên mọi trang, dán ảnh chụp màn hình, quản trị thấy ngay không cần tải lại, thời hạn xử lý | Hai cửa sổ cạnh nhau: KD001 gửi, QT001 thấy ngay và trả lời |
| 11 | Đồng ý dữ liệu cá nhân (D8) | Theo Luật 91/2025/QH15: sổ chỉ ghi thêm, mã SHA-256 nối chuỗi, giấy xác nhận in được, trang kiểm chứng | Mở Đồng ý của tôi, in giấy xác nhận, kiểm chứng mã |
| 12 | Vận hành và mở rộng (F5, F9, A8, API v1) | Nhật ký mọi thao tác, lỗi tự ghi, trang Tính năng hệ thống, đầu chờ API cho FAST và Hub công ty | Lướt Nhật ký thao tác, Tính năng hệ thống |

**Không demo** (chưa xong hoặc chưa thử thật, chỉ nhắc ở phần Lộ trình): Thực bán, công nợ (đang ẩn, chờ FAST); đồng bộ đại lý 2 chiều với FAST; km theo đường đi (OSRM vẫn tắt trên CDSV2, kiểm 02/12, hiện là km theo GPS); nhận thông báo đẩy trên Android; cài iPhone qua TestFlight; nhập Excel tài khoản bằng file thật. Tài liệu đi kèm khi nói Lộ trình: kế hoạch đưa vào dùng 3 đợt (G4), kịch bản nghiệm thu 63 ca (G2), hướng dẫn sử dụng theo vai trò (G3), link ở `TASKS.md`.

## 3. Các trường hợp có thể xảy ra vấn đề

Mức: **Cao** là gần như chắc chắn xảy ra nếu không làm trước, **TB** là có thể, **Thấp** là ít khả năng.

### 3.1. Mạng và máy chủ

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| R1 | **Điện thoại không vào được máy chủ.** `seedgw.vinaseed.com.vn` chưa có chuyển cổng 443, 80, chưa có bản ghi DNS, đang dùng chứng chỉ tự ký. Từ 02/12 app vào qua đường hầm Cloudflare tạm (đã thử thật trên iPhone), nhưng địa chỉ đường hầm **đổi mỗi khi máy chủ hoặc đường hầm khởi động lại**, khi đó app mất kết nối tới lúc nhận bản cập nhật trỏ địa chỉ mới | TB | Gửi IT 4 việc ở `deploy/windows-test/README.md` (chuyển cổng, DNS only trên Cloudflare, nạp chứng chỉ .pfx của `vinaseed.com.vn`, DNS nội bộ DC01) chậm nhất D-7. Nếu IT chưa xong thì demo bằng đường hầm: không khởi động lại CDSV2 từ D-2 (R5); máy đã khởi động lại thì báo Claude chạy lại đường hầm và gửi bản cập nhật app **trước giờ demo ít nhất 1 tiếng**, mở app 2 lần để nhận. Thử app bằng 4G ở D-3 và sáng ngày D | Chuyển sang phương án B ở mục 5: check-in ở chế độ máy bay (lượt vào hàng Chờ gửi), web trình bày bằng lượt đã có, chiếu video dự phòng phần gửi lên |
| R2 | **Máy trình chiếu không mở được web.** Hiện chỉ chính CDSV2 mở được (file hosts và chứng chỉ tự ký) | **Cao** | Hoặc trình chiếu từ CDSV2 qua Remote Desktop; hoặc trên laptop thêm `10.10.8.44 seedgw.vinaseed.com.vn` vào hosts và cài `C:\SeedGW\chung-chi\seedgw-test-seedgw.vinaseed.com.vn.cer` vào Trusted Root. Thử trên **đúng laptop, đúng mạng phòng họp** ở D-1 | Remote Desktop vào CDSV2, mở trình duyệt trên đó |
| R3 | Trình duyệt hiện "Kết nối không riêng tư" trước người xem | TB | Như R2, cài chứng chỉ; mở sẵn mọi tab trước giờ | Không bấm "Tiếp tục" trước người xem, chuyển sang tab đã mở sẵn |
| R4 | Máy chủ chậm. Đã nâng 8 vCPU, 16 GB (01/12), thử tải 02/12 khoảng 220 lượt gọi mỗi giây không lỗi, RAM trống 7,1 GB; Dashboard kỳ dài vẫn là trang nặng nhất | Thấp | Không build, không triển khai trên CDSV2 trong ngày D. Sáng ngày D mở lần lượt từng trang để làm nóng | Chọn khoảng ngày ngắn (7 ngày) trên Dashboard; đợi 2 tới 3 giây, không bấm liên tục |
| R5 | **Windows tự cập nhật và khởi động lại CDSV2.** Khi còn dùng đường hầm, khởi động lại làm app mất kết nối (R1), như đã xảy ra 01/12 lúc 17:31 | TB | Tạm dừng Windows Update 7 ngày từ D-2; không khởi động lại máy từ D-2 | Kiểm 5 dịch vụ `seedgw-*` Running, `/api/health` ra `ok`; đường hầm làm theo R1 |
| R6 | Có người triển khai bản mới đúng ngày D | Thấp | **Khoá bản từ D-2**: không merge `main`, không chạy `trien-khai.ps1`. Lịch đồng bộ git 30 phút chỉ kéo mã, không triển khai lại | Không sửa nóng trước người xem; ghi lỗi lại, sửa sau buổi |
| R7 | Wi-Fi phòng họp yếu hoặc chặn | TB | Laptop cắm dây LAN công ty; điện thoại có 4G | Điện thoại dùng 4G (chỉ được khi R1 đã xong) |

### 3.2. Dữ liệu

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| D1 | **Dashboard, Bản đồ, Báo cáo thưa hoặc trống.** CDSV2 mới nhập đại lý 27/11 và tài khoản 30/11; dữ liệu nhóm thử 17 tới 26/11 nằm ở máy chủ thử cũ. Đếm 02/12: CDSV2 chỉ có **6 lượt check-in**, đều là lượt thử | **Cao** | App đã gửi được qua đường hầm, nên **bắt đầu ngay**: 2 tới 3 người đi thị trường thật, ít nhất 3 tới 5 ngày trước D, mỗi ngày từ 8 điểm, có cả check-in Khách hàng. **Không tạo dữ liệu giả** (quy tắc dự án) | Nói rõ đây là dữ liệu đợt thử; trình bày trạng thái trống có hướng dẫn; dùng ảnh Dashboard đợt thử trong slide `docs/slides/assets/web-dashboard.png` |
| D2 | **Lộ dữ liệu cá nhân thật trên màn chiếu**: tên, số điện thoại 291 nhân viên, số điện thoại đại lý, ảnh check-in | TB | Demo bằng tài khoản mẫu KD001, QL001, LD001, QT001; lọc sẵn theo đơn vị có tài khoản mẫu | Không cuộn lâu ở danh sách Tài khoản, Đồng ý dữ liệu |
| D3 | **Mật khẩu chung `12345678`** cho mọi tài khoản kể cả ADMIN bị lộ khi gõ trước người xem | TB | Đăng nhập sẵn mọi cửa sổ; khi trình chiếu trang đăng nhập chỉ cho xem, không gõ | Nếu buộc phải gõ: tắt chiếu màn hình lúc gõ. Sau buổi đổi mật khẩu ADMIN, QT001 |
| D4 | Dữ liệu tạo trong buổi (đại lý đề xuất, yêu cầu hỗ trợ, khách hàng) lẫn vào dữ liệu thật. Khách hàng chưa có trạng thái Ngừng hoạt động, nên **KH00001 THỬ** (tạo khi thử S1) vẫn nằm trong danh sách Khách hàng của KD001 | Cao | Thống nhất tên có chữ **"THỬ DEMO"**. Dùng luôn KH00001 THỬ cho phần check-in Khách hàng, không tạo khách mới | Sau buổi: từ chối đại lý thử, đóng yêu cầu hỗ trợ, ghi lại mã để dọn |
| D5 | **Đại lý gần tôi không ra đại lý nào**: đếm 02/12, **0 trên 15.736 đại lý có toạ độ** | **Chắc chắn** | Có toạ độ cho 2 đến 3 đại lý gần nơi demo trước D-1: đi check-in lần đầu tại đại lý (tạo đề xuất toạ độ) rồi Quản trị duyệt ở tab Duyệt toạ độ, hoặc chọn toạ độ trên bản đồ ở form sửa đại lý. Nhóm thử đi thị trường (D1) cũng tự tạo toạ độ dần | Check-in loại Điểm khác, kết hợp đề xuất đại lý mới |
| D7 | KD001 không có đại lý nào | Đã xử lý 02/12 | Bạn chọn gán tạm đại lý thật. 02/12 lúc 16:30 đã gán 3 đại lý thật chưa có người phụ trách, gần trụ sở 1 Lương Định Của, cho KD001 (bảng Gán tạm cho KD001 ở mục 7). Vì quy tắc K7b chỉ gán được đại lý thuộc đơn vị của nhân viên, đơn vị phụ trách cũng chuyển tạm từ VR02 sang VINASEED. Nhật ký thao tác ghi dưới tên ADMIN, thao tác Sửa đại lý. Chưa có toạ độ: làm theo D5. Nếu buổi demo không ở trụ sở thì chọn lại đại lý gần nơi demo | Check-in Điểm khác và Khách hàng |
| D8 | **Tuyến, chỉ tiêu đều trống** nên tab Hôm nay không có dòng chỉ tiêu, tuyến hôm nay | **Chắc chắn** | Sau khi xong D7: D-2 ADMIN giao chỉ tiêu tháng cho KD001; KD001 đăng ký tuyến ngày D trên web, QL001 rồi LD001 duyệt (thử luôn luồng phê duyệt). Để lại 1 phiếu chờ QL001 để bước 7 có Cần duyệt | Bỏ phần (a) của bước 2 |
| D9 | **Chưa có Lịch vụ** trên CDSV2 (18 vụ mới nạp ở máy chủ thử cũ, không có bản sao trên máy này). Tỉnh phụ trách đã nạp 02/12 lúc 16:37 | Cao | Tỉnh phụ trách: xong, 15 đơn vị, 81 tỉnh, tính lại theo đúng quy tắc K7 (tỉnh có từ 20 đại lý đang hoạt động của đơn vị), sao lưu `seedgw-20261202-1636.dump` trước khi nạp, mỗi đơn vị một dòng nhật ký dưới tên ADMIN; sửa ở Quản trị › Cơ cấu tổ chức. Lịch vụ: cần nguồn trước D-3 (danh sách vụ trên máy chủ thử cũ, hoặc Lãnh đạo Kinh doanh chốt), rồi nhập ở Quản trị › Lịch vụ | Không nói tới kỳ Vụ; dùng Từ ngày Đến ngày |
| D6 | GPS trong phòng kín lệch xa, check-in bị cờ Xa đại lý | TB | Thử ở đúng phòng họp D-1 | Biến thành điểm cộng: chỉ ra app bắt nhập lý do và web gắn cờ, không chặn |

### 3.3. App điện thoại

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| M1 | Bản app dùng để demo. 02/12: bản **SeedGW Thử** trên Android và iPhone của bạn đã nhận bản cập nhật trỏ CDSV2 qua đường hầm, check-in lên máy chủ đúng người. Bản SeedGW (production) chưa build, không cần cho buổi demo | Thấp | Demo bằng SeedGW Thử. Mỗi lần đổi địa chỉ đường hầm thì mở app 2 lần để nhận bản cập nhật | Dùng video dự phòng |
| M2 | Phần app **chưa thử trên điện thoại thật**: check-in ở chế độ máy bay rồi tự gửi, đề xuất đại lý mới (tick Đây là đại lý mới), Đại lý gần tôi ở nơi demo. Đã thử 02/12: 6 màn chính ở cỡ chữ lớn nhất trên Android và iPhone, check-in Khách hàng, đổi tài khoản | TB | Tổng duyệt đúng 3 phần trên ở D-2 trên 2 điện thoại demo | Video dự phòng |
| M8 | iPhone thứ hai (nếu có) cài theo Chế độ nhà phát triển (M13, `docs/CAI_APP_DIEN_THOAI.md`): máy chưa đăng ký UDID trước khi build thì **không cài được**; chưa bật Developer Mode thì app không mở. iPhone của bạn đã chạy được | Thấp | Chỉ khi cần thêm iPhone: đăng ký UDID, build lại, bật Developer Mode, mở app thử ở D-3 | Dùng iPhone của bạn hoặc Android |
| M9 | Bản trên CDSV2 khác bản muốn demo | Đã xử lý 02/12 | CDSV2 chạy `e602a07`, có đủ D5, D7, M13, K4, K6, S1, F1. Từ D-2 khoá bản (R6) | Demo đúng bản đang chạy |
| M10 | Điện thoại demo trước đó đăng nhập tài khoản khác (ADMIN): dữ liệu chờ gửi từ trước bản sửa 02/12 chưa gắn người, sẽ gửi theo tài khoản đang đăng nhập | Thấp | Trước khi đổi sang KD001: để app gửi hết hàng Chờ gửi, rồi mới đăng xuất | Không ảnh hưởng buổi demo nếu hàng Chờ gửi trống |
| M3 | Hộp thoại xin quyền vị trí, máy ảnh, thông báo hiện giữa buổi; iPhone có thể hiện tiếng Anh | TB | Cấp quyền trước: vị trí "Luôn cho phép", máy ảnh, thông báo; đã đồng ý chia sẻ vị trí | Cho phép nhanh, nói "lần đầu dùng app mới hỏi" |
| M4 | Lượt vừa check-in hiện km, địa chỉ là "Đang tính" vì worker gộp việc sau 3 phút | TB | Nói trước khi chiếu; có sẵn lượt check-in làm từ sáng để chỉ km | Quay lại trang sau phần Dashboard, lượt đã tính xong |
| M5 | Thông báo đẩy không tới (Android chưa thử nhận thật) | TB | Không hứa thông báo đẩy trên Android | Chỉ chuông thông báo trên web |
| M6 | Không chiếu được màn hình điện thoại lên máy chiếu | TB | Chuẩn bị cách chiếu (cáp, ứng dụng chiếu màn hình có sẵn, hoặc camera tài liệu) và thử ở D-1 | Cầm điện thoại đi quanh cho người xem, hoặc video |
| M7 | Pin yếu, hết dung lượng 4G | Thấp | Pin trên 80%, có sạc dự phòng | |

### 3.4. Trình bày

| # | Tình huống | Làm trước |
|---|---|---|
| P1 | Quên đang Đăng nhập thay, thao tác nhầm vai trò (nhật ký ghi dưới tên quản trị) | Dùng 3 hồ sơ trình duyệt riêng cho KD001, QL001, ADMIN, đặt màu hoặc tên hồ sơ khác nhau; Đăng nhập thay chỉ để giới thiệu tính năng |
| P2 | Chạy quá giờ | Có bản rút gọn khoảng 20 phút ở mục 4 |
| P3 | Câu hỏi khó về FAST, iPhone, bảo mật, chi phí | Chuẩn bị câu trả lời ở mục 6 |
| P4 | Lỗi bất ngờ trên trang | Không sửa trước người xem; nói "đã tự ghi vào Lỗi hệ thống", mở `/quan-tri/loi-he-thong` cho xem, đây cũng là một tính năng |

### 3.5. Lỗi tiềm ẩn khi thao tác từng tính năng

Rà trong mã nguồn ngày 01/12/2026. Đây là cách hệ thống được thiết kế để chạy, nhưng dễ bị hiểu là lỗi nếu không biết trước.

| Tính năng | Điều sẽ xảy ra khi bấm | Vì sao | Cách tránh |
|---|---|---|---|
| Ảnh check-in trên web | **Ảnh không hiện** nếu trang đã mở quá 15 phút | Link ảnh có chữ ký, hết hạn sau 15 phút để bảo vệ ảnh cá nhân (`presignGetUrl`) | Mở sẵn tab để đăng nhập, nhưng **tải lại trang (F5) ngay trước khi chiếu** Báo cáo check-in, Bản đồ, Hỗ trợ có tệp |
| Check-in khi mất mạng | **Ảnh không có dòng địa chỉ**, chỉ có giờ | Địa chỉ lấy qua mạng lúc chụp; mất mạng chỉ dùng lại địa chỉ vừa lấy nếu đứng cách chỗ cũ dưới 25 m. Máy chủ bù địa chỉ sau | Trước khi bật chế độ máy bay, mở màn chụp một lần lúc có mạng tại đúng chỗ đứng. Nói trước: "địa chỉ sẽ được máy chủ bổ sung" |
| Đại lý gần tôi khi mất mạng | Báo "Chưa tìm được đại lý do mất mạng" | Danh sách đại lý gần lấy từ máy chủ | Phần check-in đại lý làm **lúc có mạng**; phần chế độ máy bay chỉ dùng **Điểm khác** |
| Đề xuất đại lý mới lúc mất mạng | Ô địa chỉ trống, **bắt buộc nhập** địa chỉ và số điện thoại | Địa chỉ điền sẵn lấy từ địa chỉ lúc chụp (xem dòng trên); hai ô này bắt buộc | Chuẩn bị sẵn nội dung để gõ nhanh |
| Đề xuất hoặc Thêm đại lý với số điện thoại bất kỳ | **Không tạo đại lý mới mà gắn vào một đại lý thật** ("Đã có đại lý ... không tạo đại lý mới") hoặc hiện cảnh báo trùng khi duyệt | Hệ thống chống trùng theo số điện thoại, mã số thuế | D-1 tìm thử số định dùng ở danh sách đại lý, chắc chắn chưa có |
| Duyệt đại lý "THỬ DEMO" | Tạo **đại lý thật, không xoá được** | Danh mục chỉ cho chuyển Ngừng hoạt động, không xoá | Sau buổi chuyển đại lý đó sang **Ngừng hoạt động**; hoặc trong buổi bấm Từ chối kèm lý do |
| Người duyệt đề xuất của KD001 | Đã kiểm CSDL 02/12: đề xuất tới **QL001** (Quản lý trực tiếp của KD001, đơn vị VINASEED bật Có cấp Quản lý) | Người duyệt là Quản lý trực tiếp nếu đơn vị bật "Có cấp Quản lý", không thì Lãnh đạo đơn vị | Không đổi Quản lý trực tiếp của KD001, không tắt Có cấp Quản lý của VINASEED trước buổi |
| Dashboard sau check-in | Số đếm hôm nay lên ngay; **km và địa chỉ của lượt vừa làm** có thể chưa có | Worker tính km sau 3 phút kể từ lần gửi cuối | Đặt bước Dashboard sau ít nhất 3 phút kể từ check-in, đúng như thứ tự kịch bản |
| Hỗ trợ cập nhật tức thì | Có thể **không tự hiện**, phải tải lại trang | Cập nhật tức thì (SSE) đã thử trên máy chủ thử cũ chạy Caddy. Trên CDSV2 đã kiểm cấu hình 01/12: IIS không giữ dữ liệu (`responseBufferLimit="0"`), không nén, chờ tối đa 10 phút, máy chủ gửi tín hiệu giữ kết nối mỗi 25 giây. **Chưa đo thật bằng một phiên đăng nhập** | Thử ở D-2 với 2 cửa sổ. Nếu không tự hiện thì báo Claude trước khoá bản; trong buổi bấm F5 |
| Đồng ý dữ liệu cá nhân | Bấm **Rút lại đồng ý** thì app của KD001 **không check-in được** cho tới khi đồng ý lại, và dòng rút lại **ghi vĩnh viễn** | Sổ đồng ý chỉ ghi thêm, có trigger chặn sửa xoá | **Không bấm Rút lại** trong buổi; chỉ mở giấy xác nhận và trang Kiểm chứng |
| Đăng nhập sẵn từ hôm trước | **Phải đăng nhập lại** nếu lúc đăng nhập không chọn Ghi nhớ đăng nhập: phiên mất khi đóng trình duyệt và hết sau 12 giờ | F1 (02/12): chỉ khi chọn Ghi nhớ mới giữ 30 ngày | Khi đặt 3 hồ sơ trình duyệt ở D-1, **chọn Ghi nhớ đăng nhập** |
| Cửa sổ C dùng QT001 | **Không thấy** nút Giao chỉ tiêu, khối Điều hành trên Dashboard, Nhật ký thao tác, Tính năng hệ thống | QT001 là Quản trị đơn vị: không có quyền giao chỉ tiêu, xem Tổng quan điều hành, không có quyền quản trị hệ thống | Cửa sổ C dùng **ADMIN** (Quản trị hệ thống) cho bước 1, 5, 6, 7, 9, 10 |
| Check-in Khách hàng | Ô chọn khách hàng **chỉ có khách của nhân viên đang đăng nhập** | Phạm vi dữ liệu | Dùng KD001 và KH00001 THỬ; nhân viên khác gõ tên tay vẫn lưu nhưng không gắn khách |
| Đăng nhập thay | Tự hết sau **30 phút**, trang chuyển về tài khoản gốc giữa lúc nói | Giới hạn an toàn của tính năng | Chỉ dùng để giới thiệu, không dùng thay cho 3 hồ sơ trình duyệt |
| Gõ sai mật khẩu | Gõ sai **10 lần trong 15 phút** thì tài khoản bị khoá 5 phút; **30 lần cùng một IP** thì cả IP bị chặn | Chống dò mật khẩu | Đăng nhập sẵn; nếu người xem tự đăng nhập thử trên mạng công ty, họ dùng chung IP với máy trình chiếu |
| Dashboard trên màn chiếu | Mục **Nhân viên chưa check-in hôm nay** hiện tên thật của nhiều nhân viên | Dữ liệu thật 291 người | Lọc theo đơn vị có tài khoản mẫu trước khi chiếu |
| Chỉ tiêu | Chỉ giao hoặc sửa được **tháng này và tháng sau** | Quy tắc đã duyệt 17/11 | Demo tháng 12/2026 hoặc 1/2027 |
| Tuyến | Tuyến nộp sau hạn bị gắn nhãn **Nộp muộn** | Hạn nộp ở Tham số | Nói đây là tính năng kỷ luật, không phải lỗi |
| Yêu cầu hỗ trợ "THỬ DEMO" | Chiếm một mã HT thật, không xoá được | Mã cấp theo dải mỗi năm, nhật ký đầy đủ | Sau buổi chuyển Đã xong |
| Xuất Excel | Trình duyệt hỏi nơi lưu hoặc hiện thanh tải xuống | Cài đặt trình duyệt của laptop | D-1 đặt trình duyệt tự lưu vào Tải xuống, mở sẵn Excel |

## 4. Kịch bản demo (khoảng 33 phút)

Chuẩn bị: 3 cửa sổ trình duyệt đã đăng nhập có chọn Ghi nhớ đăng nhập (A: **KD001** Nhân viên kinh doanh, B: **QL001** Quản lý, C: **ADMIN** Quản trị hệ thống; QT001 thiếu quyền ở bước 6, 7, 10); điện thoại đăng nhập **KD001**, đang chiếu lên màn hình. Mỗi bước mở sẵn trang thành tab.

| Bước | Thời gian | Ai | Trang | Thao tác | Câu chốt |
|---|---|---|---|---|---|
| 0. Bài toán | 2' | | Slide | Quản lý thị trường hiện rời rạc: Zalo, Excel, gọi điện hỏi | "SeedGW gom check-in, đại lý, tuyến, chỉ tiêu, báo cáo vào một chỗ" |
| 1. Vào hệ thống | 2' | C | `/login` rồi `/hub` | Cho xem trang đăng nhập (không gõ), Hub 2 bộ phận, Việc cần làm có số thật, Ctrl K tìm không dấu một đại lý | "Mở máy là biết hôm nay cần làm gì" |
| 2. Check-in trực tiếp | 7' | Điện thoại | Tab Hôm nay | (a) Dòng chỉ tiêu tháng, tuyến hôm nay, Chỉ đường. (b) Đại lý gần tôi, chụp ảnh, xem giờ và địa chỉ in trên ảnh. (c) Check-in loại **Khách hàng**, chọn KH00001 THỬ. (d) Bật chế độ máy bay, check-in Điểm khác, tick **Đây là đại lý mới**, điền "THỬ DEMO ...", thấy Chờ gửi. (e) Tắt máy bay, app tự gửi | "Giờ trên ảnh là giờ máy chủ. Mất sóng ở ruộng vẫn check-in được, không mất lượt nào. Gặp nông dân cũng ghi được" |
| 3. Web nhận ngay | 5' | B, rồi A | `/kinh-doanh/check-in`, tab Bản đồ, `/kinh-doanh/khach-hang` | Lượt vừa làm, ảnh, cờ; Bản đồ hành trình trong ngày; Xuất Excel. Cửa sổ A mở hồ sơ KH00001 THỬ, phần Viếng thăm có lượt vừa làm | "Quản lý không cần gọi hỏi em đang ở đâu" |
| 4. Duyệt đại lý mới | 2' | B rồi A | `/kinh-doanh/can-duyet`, tab Đại lý mới | QL001 duyệt đại lý vừa đề xuất; sang cửa sổ A thấy chuông thông báo | "Danh mục đại lý lớn lên từ thị trường, có ảnh và toạ độ" |
| 5. Danh mục sạch | 3' | C | `/quan-tri/dai-ly` | Lọc Vùng, Tỉnh; tab Đại lý trùng, Số điện thoại sai; Thêm đại lý chọn tỉnh, xã mới | "Danh mục cũ có hàng nghìn số điện thoại sai và đại lý trùng, hệ thống chỉ ra để sửa" (đọc số thật trên tab trước khi nói) |
| 6. Dashboard | 3' | C | `/dashboard` | Khối Điều hành: Cần chú ý, So sánh đơn vị. Đổi Từ ngày Đến ngày, lọc Vùng; độ phủ theo vùng và theo cấp, đại lý quá mốc, kỷ luật check-in, xếp hạng nhân viên; bấm vào số để xem danh sách | "Một màn hình là biết vùng nào, đại lý nào bị bỏ quên" |
| 7. Chỉ tiêu, tuyến, báo cáo | 2' | C | `/kinh-doanh/chi-tieu?tab=giao`, `/kinh-doanh/tuyen-vieng-tham`, `/kinh-doanh/bao-cao` | Giao chỉ tiêu (lượt, đại lý, ngày đi thị trường, % tuyến); báo cáo theo đơn vị, xuất Excel | "Giao việc, đo kết quả trên cùng một số liệu" |
| 8. Phân quyền | 1' | A | `/dashboard` | Cùng trang nhưng KD001 chỉ thấy số của mình; Ctrl K không ra tài khoản | "Mỗi người chỉ thấy đúng phạm vi, máy chủ kiểm chứ không chỉ ẩn nút" |
| 9. Hỗ trợ tức thì | 1,5' | A và C cạnh nhau | Nút nổi Hỗ trợ, `/quan-tri/ho-tro` | A gửi "THỬ DEMO" kèm ảnh chụp màn hình; C thấy ngay không tải lại, trả lời; A có số đỏ | "Thay cho nhắn Zalo rời rạc, có người nhận, có thời hạn" |
| 10. Tin cậy và tuân thủ | 1,5' | A rồi C | `/dong-y-cua-toi`, `/kiem-chung-dong-y`, `/quan-tri/nhat-ky`, `/quan-tri/tinh-nang` | Giấy xác nhận đồng ý, kiểm chứng mã; nhật ký thao tác; trang Tính năng hệ thống | "Sẵn sàng cho Luật Bảo vệ dữ liệu cá nhân 91/2025" |
| 11. Lộ trình, hỏi đáp | 3' | | Slide, tài liệu G4 | Mở mạng máy chủ, phát hành app, nghiệm thu 63 ca (G2), dùng thật theo 3 đợt từ 1/3/2027 (G4), hướng dẫn theo vai trò (G3); FAST (đại lý 2 chiều, Thực bán, công nợ) khi FAST cấp API | |

**Bản rút gọn khoảng 20 phút**: bước 1, 2 (bỏ c), 3 (bỏ phần khách hàng), 4, 6, 11. Bản 01/12 ghi 27 và 12 phút là cộng sai, nay cộng lại theo cột Thời gian.

## 5. Phương án dự phòng

| Sự cố | Phương án |
|---|---|
| App không gửi được lên máy chủ (R1, M1) | **Phương án B**: bước 2 làm đủ đến khi lượt nằm ở Chờ gửi, nói rõ "đang chờ IT mở mạng ra Internet"; bước 3 dùng lượt đã có trên máy chủ (nếu có) hoặc video; bước 4 dùng một đề xuất "THỬ DEMO" tạo trên web từ trước bằng KD001 (Thêm đại lý trên web cũng ra đề xuất chờ QL001 duyệt) |
| Web không mở được trên laptop (R2) | Remote Desktop vào CDSV2 |
| Máy chủ đơ (R4) | Chuyển sang slide có ảnh chụp từng trang (`docs/slides`), tiếp tục phần nói; trong lúc đó khởi động lại dịch vụ `seedgw-web` |
| Mọi thứ hỏng | Video quay ở D-2 cho cả luồng app và web |

## 6. Câu hỏi có thể gặp

| Câu hỏi | Trả lời ngắn |
|---|---|
| Có nối FAST chưa, có doanh số chưa? | Trang Kết nối và API v1 đã sẵn, mã hoá tài khoản FAST; đang chờ FAST cấp địa chỉ, tài khoản API và trả lời 14 câu hỏi. Thực bán, công nợ bật lại khi có dữ liệu FAST |
| Nhân viên giả check-in được không? | Giờ máy chủ in trên ảnh, vết GPS, cờ Xa đại lý, Di chuyển nhanh bất thường, Máy root. Không chặn để không ảnh hưởng công việc, nhưng quản lý thấy hết |
| Dữ liệu và ảnh lưu ở đâu? | Máy chủ của công ty (CDSV2), kết nối thẳng HTTPS, không qua bên thứ ba. Ảnh 45 ngày, check-in 18 tháng, có sao lưu |
| iPhone cài thế nào? | Đang làm TestFlight, phát hành chính thức qua App Store không công khai; Android cài file APK |
| Hao pin không? | Ghi hành trình theo tham số (5 giây, tự dừng 20:00), chỉnh được ở Tham số; đã đo trong đợt thử |
| Máy chủ chịu được bao nhiêu người? | Thử tải 02/12 trên CDSV2: khoảng 220 lượt gọi mỗi giây, không lỗi, gấp khoảng 45 lần tải bình quân của 300 nhân viên. Trước khi dùng toàn công ty sẽ chạy thêm tiến trình web để dùng hết 8 vCPU |
| Nhiều người dùng chung một điện thoại được không? | Được. Lượt chờ gửi, ảnh, hành trình gắn với tài khoản đang đăng nhập; đăng xuất thì app dừng ghi, gửi giờ kết thúc rồi mới thoát (đã thử 02/12 trên iPhone) |
| Bao giờ dùng thật? | Mở mạng máy chủ và phát hành app trước, nghiệm thu tháng 2, dùng 3 đợt từ 1/3/2027 |
| Chi phí? | Không thuê phần mềm; chi phí đã biết: Apple 99 USD một năm, Google Play khoảng 25 USD một lần; API FAST chưa biết |

## 7. Lịch chuẩn bị

| Khi | Việc | Ai |
|---|---|---|
| D-7 | Chốt ngày, phòng, máy chiếu, mạng dây, người xem. Gửi IT 4 việc của R1 và nâng RAM 16 GB | Bạn |
| Ngay từ 02/12 | Đi thị trường lấy dữ liệu thật (D1), app đã gửi được qua đường hầm; mỗi lượt check-in đầu tại đại lý tạo đề xuất toạ độ, Quản trị duyệt trong ngày (D5). Chọn cách xử lý D7 (KD001 chưa có đại lý) | Bạn và nhóm thử |
| D-5 | Kiểm số lượt trên Dashboard đủ cho buổi demo chưa (D1). Xong D7 theo cách đã chọn. Nếu IT đã mở mạng: đổi app sang tên miền, gửi bản cập nhật | Bạn và Claude |
| D-3 | Thử app bằng 4G từ ngoài công ty: đăng nhập, check-in, ảnh lên web. Nạp Lịch vụ, tỉnh phụ trách (D9). Giao chỉ tiêu, đăng ký và duyệt tuyến ngày D cho KD001 (D8) | Bạn và Claude |
| D-2 | **Khoá bản** (R6), hoãn Windows Update, không khởi động lại CDSV2 (R5), sao lưu bằng `sao-luu.ps1`. Tổng duyệt toàn bộ kịch bản có bấm giờ, ghi lỗi; thử 3 phần app chưa thử (M2) và Hỗ trợ tức thì với 2 cửa sổ. Quay video dự phòng | Bạn và Claude |
| D-1 | Ở đúng phòng họp: thử laptop mở web (R2), chiếu màn hình điện thoại (M6), GPS (D6). Chọn đại lý gần (D5). Đặt 3 hồ sơ trình duyệt KD001, QL001, ADMIN, chọn Ghi nhớ đăng nhập (P1). Xoá thông báo cũ, đóng yêu cầu hỗ trợ cũ để màn hình gọn | Bạn |
| Ngày D, trước 30 phút | Danh sách kiểm tra dưới đây | Bạn |
| Sau buổi | Trả 3 đại lý gán tạm về VR02, bỏ người phụ trách (D7, bảng dưới). Dọn dữ liệu "THỬ DEMO" (D4), đổi mật khẩu ADMIN, QT001 (D3), ghi góp ý vào `TASKS.md`, mở khoá bản | Bạn và Claude |

### Gán tạm cho KD001 (trả lại sau buổi)

Gán 02/12 lúc 16:30, đứng tên ADMIN, có nhật ký thao tác. Trước khi gán, cả 3 đại lý thuộc VR02 (Công ty Vina Agrifood), chưa có người phụ trách, chưa có toạ độ, chưa có mã FAST. Sau buổi demo: sửa từng đại lý ở Quản trị › Đại lý, đơn vị về **VR02**, nhân viên phụ trách để **Chờ gán**. Toạ độ tạo trong lúc chuẩn bị thì giữ lại, vì đó là toạ độ thật.

| Mã (hệ thống cũ) | Tên | Địa chỉ | Trước | Trong thời gian demo |
|---|---|---|---|---|
| VR02.C2.0035517 | Đại lý gạo bột xay | 34B12 Lương Định Của, P. Kim Liên, Q. Đống Đa | VR02, chưa gán | VINASEED, KD001 |
| VR02.C2.0035488 | Shop trang anh | 137 Phương Mai, P. Phương Mai, Q. Đống Đa | VR02, chưa gán | VINASEED, KD001 |
| VR02.C2.0035520 | Mini mart | 83 Đặng Văn Ngữ, P. Trung Tự, Q. Đống Đa | VR02, chưa gán | VINASEED, KD001 |

### Kiểm tra 30 phút trước giờ demo

- [ ] `https://seedgw.vinaseed.com.vn/api/health` ra `"status":"ok"`.
- [ ] 5 dịch vụ `seedgw-postgres`, `seedgw-redis`, `seedgw-minio`, `seedgw-web`, `seedgw-worker` đều Running.
- [ ] Trang Lỗi hệ thống không có lỗi mới trong ngày.
- [ ] 3 cửa sổ trình duyệt đã đăng nhập đúng tài khoản, các tab của mục 4 đã mở và tải xong, không có cảnh báo chứng chỉ.
- [ ] Ngay trước khi chiếu trang có ảnh: tải lại trang (link ảnh hết hạn sau 15 phút).
- [ ] Nếu còn dùng đường hầm: máy chủ không khởi động lại từ D-2, đường hầm đang chạy; điện thoại mở tab Lịch sử khi có mạng thấy lượt trên máy chủ (không hiện báo mất mạng).
- [ ] Tab Bản đồ hành trình hiện nền bản đồ.
- [ ] Điện thoại: đã mở app 2 lần sau bản cập nhật gần nhất, đăng nhập KD001, pin trên 80%, vị trí bật, có 4G, đang chiếu lên màn hình.
- [ ] Hàng Chờ gửi trên app đang trống.
- [ ] Video dự phòng và slide mở sẵn.
