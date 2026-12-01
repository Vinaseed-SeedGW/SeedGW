# Kế hoạch demo SeedGW

Bản 01/12/2026, thay cho kịch bản 27/11 trong `TASKS.md` (buổi 27/11 đã huỷ). Ngày demo chưa chốt, trong tài liệu gọi là **ngày D**.

Máy chủ dùng để demo: **CDSV2** `https://seedgw.vinaseed.com.vn`, bản `2f4f80c` (kiểm 01/12 lúc 09:07: `/api/health` trả `ok`, 5 dịch vụ `seedgw-*` đang chạy, RAM trống 1,8 trên 8 GB).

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
| 6 | Dashboard ngay trên Hub (K0 tới K8, D3) | Độ phủ theo cấp và đơn vị, đại lý quá mốc chưa ghé, kỷ luật check-in, xếp hạng nhân viên, lọc Từ ngày Đến ngày, Vùng | Đổi khoảng ngày, lọc vùng, bấm sang danh sách đại lý quá mốc |
| 7 | Danh mục đại lý sạch (A7, A7b, A7c, M10c) | 15.802 đại lý, 34 tỉnh mới, 3.321 xã phường, tìm không dấu, gộp trùng, sửa số điện thoại sai | Tìm "dai ly" không dấu, mở tab Đại lý trùng, Thêm đại lý có chọn xã |
| 8 | Phân quyền 5 vai trò và phạm vi dữ liệu (F3, F3b) | Cùng một trang, mỗi người chỉ thấy dữ liệu của mình hoặc đơn vị mình; Ctrl K tìm đúng phạm vi | So Dashboard của KD001 và LD001; Ctrl K bằng KD001 không ra tài khoản |
| 9 | Tuyến, Chỉ tiêu, phê duyệt nhiều cấp (S8, K3, A10b) | Giao chỉ tiêu cho đơn vị, nhân viên; tuyến đi Quản lý rồi Lãnh đạo duyệt; trả lại kèm lý do | Mở Giao chỉ tiêu, Cần duyệt, duyệt một phiếu |
| 10 | Hỗ trợ tức thì (T1 tới T6) | Nút nổi trên mọi trang, dán ảnh chụp màn hình, quản trị thấy ngay không cần tải lại, thời hạn xử lý | Hai cửa sổ cạnh nhau: KD001 gửi, QT001 thấy ngay và trả lời |
| 11 | Đồng ý dữ liệu cá nhân (D8) | Theo Luật 91/2025/QH15: sổ chỉ ghi thêm, mã SHA-256 nối chuỗi, giấy xác nhận in được, trang kiểm chứng | Mở Đồng ý của tôi, in giấy xác nhận, kiểm chứng mã |
| 12 | Vận hành và mở rộng (F5, F9, A8, API v1) | Nhật ký mọi thao tác, lỗi tự ghi, trang Tính năng hệ thống, đầu chờ API cho FAST và Hub công ty | Lướt Nhật ký thao tác, Tính năng hệ thống |

**Không demo** (chưa xong hoặc chưa thử thật, chỉ nhắc ở phần Lộ trình): Thực bán, công nợ (đang ẩn, chờ FAST); đồng bộ đại lý 2 chiều với FAST; km theo đường đi (OSRM đang tắt trên CDSV2, hiện là km theo GPS); chọn khách hàng khi check-in trên app; nhận thông báo đẩy trên Android; cài iPhone qua TestFlight; nhập Excel tài khoản bằng file thật.

## 3. Các trường hợp có thể xảy ra vấn đề

Mức: **Cao** là gần như chắc chắn xảy ra nếu không làm trước, **TB** là có thể, **Thấp** là ít khả năng.

### 3.1. Mạng và máy chủ

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| R1 | **Điện thoại không vào được máy chủ.** `seedgw.vinaseed.com.vn` chưa có chuyển cổng 443, 80, chưa có bản ghi DNS, đang dùng chứng chỉ tự ký, nên app ngoài Internet hay qua 4G đều không kết nối được | **Cao** | Gửi IT 4 việc ở `deploy/windows-test/README.md` (chuyển cổng, DNS only trên Cloudflare, nạp chứng chỉ .pfx của `vinaseed.com.vn`, DNS nội bộ DC01) chậm nhất D-7. Thử đăng nhập app bằng 4G ở D-3 | Chuyển sang phương án B ở mục 5: check-in ở chế độ máy bay (lượt vào hàng Chờ gửi), web trình bày bằng lượt đã có, chiếu video dự phòng phần gửi lên |
| R2 | **Máy trình chiếu không mở được web.** Hiện chỉ chính CDSV2 mở được (file hosts và chứng chỉ tự ký) | **Cao** | Hoặc trình chiếu từ CDSV2 qua Remote Desktop; hoặc trên laptop thêm `10.10.8.44 seedgw.vinaseed.com.vn` vào hosts và cài `C:\SeedGW\chung-chi\seedgw-test-seedgw.vinaseed.com.vn.cer` vào Trusted Root. Thử trên **đúng laptop, đúng mạng phòng họp** ở D-1 | Remote Desktop vào CDSV2, mở trình duyệt trên đó |
| R3 | Trình duyệt hiện "Kết nối không riêng tư" trước người xem | TB | Như R2, cài chứng chỉ; mở sẵn mọi tab trước giờ | Không bấm "Tiếp tục" trước người xem, chuyển sang tab đã mở sẵn |
| R4 | **Máy chủ chậm hoặc đơ** vì RAM 8 GB chỉ còn khoảng 1,8 GB trống; Dashboard kỳ dài nặng nhất | TB | Nhờ IT nâng 16 GB. Không build, không triển khai trên CDSV2 trong ngày D. Sáng ngày D mở lần lượt từng trang để làm nóng | Chọn khoảng ngày ngắn (7 ngày) trên Dashboard; đợi 2 tới 3 giây, không bấm liên tục |
| R5 | **Windows tự cập nhật và khởi động lại CDSV2** | TB | Tạm dừng Windows Update 7 ngày từ D-2; không khởi động lại máy từ D-1 | Nếu đã khởi động lại: kiểm 5 dịch vụ `seedgw-*` Running và `/api/health` ra `ok` |
| R6 | Có người triển khai bản mới đúng ngày D | Thấp | **Khoá bản từ D-2**: không merge `main`, không chạy `trien-khai.ps1`. Lịch đồng bộ git 30 phút chỉ kéo mã, không triển khai lại | Không sửa nóng trước người xem; ghi lỗi lại, sửa sau buổi |
| R7 | Wi-Fi phòng họp yếu hoặc chặn | TB | Laptop cắm dây LAN công ty; điện thoại có 4G | Điện thoại dùng 4G (chỉ được khi R1 đã xong) |

### 3.2. Dữ liệu

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| D1 | **Dashboard, Bản đồ, Báo cáo thưa hoặc trống.** CDSV2 mới nhập đại lý 27/11 và tài khoản 30/11; dữ liệu nhóm thử 17 tới 26/11 nằm ở máy chủ thử cũ. Chưa kiểm được số lượt check-in trên CDSV2 (cần bạn mở Dashboard xem) | **Cao** | Ngay khi R1 xong, 2 tới 3 người đi thị trường thật 3 tới 5 ngày trước D, mỗi ngày từ 8 điểm. **Không tạo dữ liệu giả** (quy tắc dự án) | Nói rõ đây là dữ liệu đợt thử; trình bày trạng thái trống có hướng dẫn; dùng ảnh Dashboard đợt thử trong slide `docs/slides/assets/web-dashboard.png` |
| D2 | **Lộ dữ liệu cá nhân thật trên màn chiếu**: tên, số điện thoại 291 nhân viên, số điện thoại đại lý, ảnh check-in | TB | Demo bằng tài khoản mẫu KD001, QL001, LD001, QT001; lọc sẵn theo đơn vị có tài khoản mẫu | Không cuộn lâu ở danh sách Tài khoản, Đồng ý dữ liệu |
| D3 | **Mật khẩu chung `12345678`** cho mọi tài khoản kể cả ADMIN bị lộ khi gõ trước người xem | TB | Đăng nhập sẵn mọi cửa sổ; khi trình chiếu trang đăng nhập chỉ cho xem, không gõ | Nếu buộc phải gõ: tắt chiếu màn hình lúc gõ. Sau buổi đổi mật khẩu ADMIN, QT001 |
| D4 | Dữ liệu tạo trong buổi (đại lý đề xuất, yêu cầu hỗ trợ, khách hàng) lẫn vào dữ liệu thật | Cao | Thống nhất tên có chữ **"THỬ DEMO"** | Sau buổi: từ chối đại lý thử, đóng yêu cầu hỗ trợ, ghi lại mã để dọn |
| D5 | **Đại lý gần tôi không ra đại lý nào** vì phần lớn đại lý chưa có toạ độ | Cao | D-1 chọn 2 đến 3 đại lý gần nơi demo đã có toạ độ (hoặc đi check-in lần đầu để tạo đề xuất toạ độ rồi duyệt) và gán cho KD001 | Check-in loại Điểm khác, kết hợp đề xuất đại lý mới |
| D6 | GPS trong phòng kín lệch xa, check-in bị cờ Xa đại lý | TB | Thử ở đúng phòng họp D-1 | Biến thành điểm cộng: chỉ ra app bắt nhập lý do và web gắn cờ, không chặn |

### 3.3. App điện thoại

| # | Tình huống | Mức | Làm trước | Xử lý tại chỗ |
|---|---|---|---|---|
| M1 | **Chưa xác định bản app nào trỏ về CDSV2.** Bản SeedGW (production) cần biến `EXPO_PUBLIC_API_URL` trên EAS và một bản build; bản SeedGW Thử trỏ máy chủ thử cũ | **Cao** | D-5: tạo biến trên EAS môi trường production, build APK production (và iPhone nếu kịp), cài lên 2 điện thoại demo, đăng nhập KD001 | Dùng video dự phòng |
| M2 | App tinh gọn 3 tab (M12, gửi qua cập nhật 25/11) và giao diện mới đồng nhất web (M13, 01/12) **chưa thử trên điện thoại thật** | **Cao** | Tổng duyệt toàn bộ phần app trên đúng 2 điện thoại demo ở D-2 | Video dự phòng |
| M8 | iPhone cài theo Chế độ nhà phát triển (M13, `docs/CAI_APP_DIEN_THOAI.md`): máy chưa đăng ký UDID trước khi build thì **không cài được**; chưa bật Developer Mode thì app không mở | TB | Đăng ký UDID iPhone demo, build lại bản iPhone sau khi đăng ký, bật Developer Mode, mở app thử ở D-3 | Dùng điện thoại Android |
| M9 | Máy chủ CDSV2 vẫn chạy bản `2f4f80c`; thay đổi web ngày 01/12 (D5 tối ưu API app, D7 giao diện 42 trang) **chưa triển khai** | TB | Nếu muốn demo các thay đổi này: triển khai và thử lại trước D-2, sau đó khoá bản | Demo đúng bản đang chạy, không nhắc thay đổi chưa triển khai |
| M3 | Hộp thoại xin quyền vị trí, máy ảnh, thông báo hiện giữa buổi; iPhone có thể hiện tiếng Anh | TB | Cấp quyền trước: vị trí "Luôn cho phép", máy ảnh, thông báo; đã đồng ý chia sẻ vị trí | Cho phép nhanh, nói "lần đầu dùng app mới hỏi" |
| M4 | Lượt vừa check-in hiện km, địa chỉ là "Đang tính" vì worker gộp việc sau 3 phút | TB | Nói trước khi chiếu; có sẵn lượt check-in làm từ sáng để chỉ km | Quay lại trang sau phần Dashboard, lượt đã tính xong |
| M5 | Thông báo đẩy không tới (Android chưa thử nhận thật) | TB | Không hứa thông báo đẩy trên Android | Chỉ chuông thông báo trên web |
| M6 | Không chiếu được màn hình điện thoại lên máy chiếu | TB | Chuẩn bị cách chiếu (cáp, ứng dụng chiếu màn hình có sẵn, hoặc camera tài liệu) và thử ở D-1 | Cầm điện thoại đi quanh cho người xem, hoặc video |
| M7 | Pin yếu, hết dung lượng 4G | Thấp | Pin trên 80%, có sạc dự phòng | |

### 3.4. Trình bày

| # | Tình huống | Làm trước |
|---|---|---|
| P1 | Quên đang Đăng nhập thay, thao tác nhầm vai trò (nhật ký ghi dưới tên quản trị) | Dùng 3 hồ sơ trình duyệt riêng cho KD001, QL001, LD001 hoặc QT001, đặt màu hoặc tên hồ sơ khác nhau; Đăng nhập thay chỉ để giới thiệu tính năng |
| P2 | Chạy quá giờ | Có bản rút gọn 12 phút ở mục 4 |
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
| Người duyệt đề xuất của KD001 | Đề xuất có thể **không nằm ở QL001** mà ở LD001 hoặc Quản trị hệ thống | Người duyệt là Quản lý trực tiếp nếu đơn vị bật "Có cấp Quản lý", không thì Lãnh đạo đơn vị | D-1 cho KD001 đề xuất thử, xem câu báo "Đã gửi đề xuất, chờ ... duyệt", rồi từ chối đề xuất thử đó |
| Dashboard sau check-in | Số đếm hôm nay lên ngay; **km và địa chỉ của lượt vừa làm** có thể chưa có | Worker tính km sau 3 phút kể từ lần gửi cuối | Đặt bước Dashboard sau ít nhất 3 phút kể từ check-in, đúng như thứ tự kịch bản |
| Hỗ trợ cập nhật tức thì | Có thể **không tự hiện**, phải tải lại trang | Cập nhật tức thì (SSE) đã thử trên máy chủ thử cũ chạy Caddy. Trên CDSV2 đã kiểm cấu hình 01/12: IIS không giữ dữ liệu (`responseBufferLimit="0"`), không nén, chờ tối đa 10 phút, máy chủ gửi tín hiệu giữ kết nối mỗi 25 giây. **Chưa đo thật bằng một phiên đăng nhập** | Thử ở D-2 với 2 cửa sổ. Nếu không tự hiện thì báo Claude trước khoá bản; trong buổi bấm F5 |
| Đồng ý dữ liệu cá nhân | Bấm **Rút lại đồng ý** thì app của KD001 **không check-in được** cho tới khi đồng ý lại, và dòng rút lại **ghi vĩnh viễn** | Sổ đồng ý chỉ ghi thêm, có trigger chặn sửa xoá | **Không bấm Rút lại** trong buổi; chỉ mở giấy xác nhận và trang Kiểm chứng |
| Đăng nhập thay | Tự hết sau **30 phút**, trang chuyển về tài khoản gốc giữa lúc nói | Giới hạn an toàn của tính năng | Chỉ dùng để giới thiệu, không dùng thay cho 3 hồ sơ trình duyệt |
| Gõ sai mật khẩu | Gõ sai **10 lần trong 15 phút** thì tài khoản bị khoá 5 phút; **30 lần cùng một IP** thì cả IP bị chặn | Chống dò mật khẩu | Đăng nhập sẵn; nếu người xem tự đăng nhập thử trên mạng công ty, họ dùng chung IP với máy trình chiếu |
| Dashboard trên màn chiếu | Mục **Nhân viên chưa check-in hôm nay** hiện tên thật của nhiều nhân viên | Dữ liệu thật 291 người | Lọc theo đơn vị có tài khoản mẫu trước khi chiếu |
| Chỉ tiêu | Chỉ giao hoặc sửa được **tháng này và tháng sau** | Quy tắc đã duyệt 17/11 | Demo tháng 12/2026 hoặc 1/2027 |
| Tuyến | Tuyến nộp sau hạn bị gắn nhãn **Nộp muộn** | Hạn nộp ở Tham số | Nói đây là tính năng kỷ luật, không phải lỗi |
| Yêu cầu hỗ trợ "THỬ DEMO" | Chiếm một mã HT thật, không xoá được | Mã cấp theo dải mỗi năm, nhật ký đầy đủ | Sau buổi chuyển Đã xong |
| Xuất Excel | Trình duyệt hỏi nơi lưu hoặc hiện thanh tải xuống | Cài đặt trình duyệt của laptop | D-1 đặt trình duyệt tự lưu vào Tải xuống, mở sẵn Excel |

## 4. Kịch bản demo (khoảng 27 phút)

Chuẩn bị: 3 cửa sổ trình duyệt đã đăng nhập (A: **KD001** Nhân viên kinh doanh, B: **QL001** Quản lý, C: **QT001** hoặc **ADMIN**); điện thoại đăng nhập **KD001**, đang chiếu lên màn hình. Mỗi bước mở sẵn trang thành tab.

| Bước | Thời gian | Ai | Trang | Thao tác | Câu chốt |
|---|---|---|---|---|---|
| 0. Bài toán | 2' | | Slide | Quản lý thị trường hiện rời rạc: Zalo, Excel, gọi điện hỏi | "SeedGW gom check-in, đại lý, tuyến, chỉ tiêu, báo cáo vào một chỗ" |
| 1. Vào hệ thống | 2' | C | `/login` rồi `/hub` | Cho xem trang đăng nhập (không gõ), Hub 2 bộ phận, Việc cần làm có số thật, Ctrl K tìm không dấu một đại lý | "Mở máy là biết hôm nay cần làm gì" |
| 2. Check-in trực tiếp | 6' | Điện thoại | Tab Hôm nay | (a) Dòng chỉ tiêu tháng, tuyến hôm nay, Chỉ đường. (b) Đại lý gần tôi, chụp ảnh, xem giờ và địa chỉ in trên ảnh. (c) Bật chế độ máy bay, check-in Điểm khác, tick **Đây là đại lý mới**, điền "THỬ DEMO ...", thấy Chờ gửi. (d) Tắt máy bay, app tự gửi | "Giờ trên ảnh là giờ máy chủ. Mất sóng ở ruộng vẫn check-in được, không mất lượt nào" |
| 3. Web nhận ngay | 4' | B | `/kinh-doanh/check-in`, tab Bản đồ | Lượt vừa làm, ảnh, cờ; Bản đồ hành trình trong ngày; Xuất Excel | "Quản lý không cần gọi hỏi em đang ở đâu" |
| 4. Duyệt đại lý mới | 2' | B rồi A | `/kinh-doanh/can-duyet`, tab Đại lý mới | QL001 duyệt đại lý vừa đề xuất; sang cửa sổ A thấy chuông thông báo | "Danh mục đại lý lớn lên từ thị trường, có ảnh và toạ độ" |
| 5. Danh mục sạch | 3' | C | `/quan-tri/dai-ly` | Lọc Vùng, Tỉnh; tab Đại lý trùng, Số điện thoại sai; Thêm đại lý chọn tỉnh, xã mới | "Danh mục cũ có hàng nghìn số điện thoại sai và đại lý trùng, hệ thống chỉ ra để sửa" (đọc số thật trên tab trước khi nói) |
| 6. Dashboard | 3' | Lãnh đạo (C hoặc LD001) | `/dashboard` | Đổi Từ ngày Đến ngày, lọc Vùng; độ phủ, đại lý quá mốc theo cấp, kỷ luật check-in, xếp hạng nhân viên; bấm vào số để xem danh sách | "Một màn hình là biết đại lý nào bị bỏ quên" |
| 7. Chỉ tiêu, tuyến, báo cáo | 2' | C | `/kinh-doanh/chi-tieu?tab=giao`, `/kinh-doanh/tuyen-vieng-tham`, `/kinh-doanh/bao-cao` | Giao chỉ tiêu (lượt, đại lý, ngày đi thị trường, % tuyến); báo cáo theo đơn vị, xuất Excel | "Giao việc, đo kết quả trên cùng một số liệu" |
| 8. Phân quyền | 1' | A | `/dashboard` | Cùng trang nhưng KD001 chỉ thấy số của mình; Ctrl K không ra tài khoản | "Mỗi người chỉ thấy đúng phạm vi, máy chủ kiểm chứ không chỉ ẩn nút" |
| 9. Hỗ trợ tức thì | 1,5' | A và C cạnh nhau | Nút nổi Hỗ trợ, `/quan-tri/ho-tro` | A gửi "THỬ DEMO" kèm ảnh chụp màn hình; C thấy ngay không tải lại, trả lời; A có số đỏ | "Thay cho nhắn Zalo rời rạc, có người nhận, có thời hạn" |
| 10. Tin cậy và tuân thủ | 1,5' | A rồi C | `/dong-y-cua-toi`, `/kiem-chung-dong-y`, `/quan-tri/nhat-ky`, `/quan-tri/tinh-nang` | Giấy xác nhận đồng ý, kiểm chứng mã; nhật ký thao tác; trang Tính năng hệ thống | "Sẵn sàng cho Luật Bảo vệ dữ liệu cá nhân 91/2025" |
| 11. Lộ trình, hỏi đáp | 3' | | Slide | FAST (đại lý 2 chiều, Thực bán, công nợ), phát hành app, mở mạng máy chủ, nghiệm thu, dùng thật theo 3 đợt từ 1/3/2027 | |

**Bản rút gọn 12 phút**: bước 1, 2, 3, 4, 6, 11.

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
| Bao giờ dùng thật? | Mở mạng máy chủ và phát hành app trước, nghiệm thu tháng 2, dùng 3 đợt từ 1/3/2027 |
| Chi phí? | Không thuê phần mềm; chi phí đã biết: Apple 99 USD một năm, Google Play khoảng 25 USD một lần; API FAST chưa biết |

## 7. Lịch chuẩn bị

| Khi | Việc | Ai |
|---|---|---|
| D-7 | Chốt ngày, phòng, máy chiếu, mạng dây, người xem. Gửi IT 4 việc của R1 và nâng RAM 16 GB | Bạn |
| D-5 | Biến `EXPO_PUBLIC_API_URL` trên EAS production, build và cài app trên 2 điện thoại (M1). Bắt đầu đi thị trường lấy dữ liệu thật (D1) | Bạn và Claude |
| D-3 | Thử app bằng 4G từ ngoài công ty: đăng nhập, check-in, ảnh lên web | Bạn |
| D-2 | **Khoá bản** (R6), hoãn Windows Update (R5), sao lưu bằng `sao-luu.ps1`. Tổng duyệt toàn bộ kịch bản có bấm giờ, ghi lỗi. Quay video dự phòng | Bạn và Claude |
| D-1 | Ở đúng phòng họp: thử laptop mở web (R2), chiếu màn hình điện thoại (M6), GPS (D6). Chọn đại lý gần (D5). Đặt 3 hồ sơ trình duyệt (P1). Xoá thông báo cũ, đóng yêu cầu hỗ trợ cũ để màn hình gọn | Bạn |
| Ngày D, trước 30 phút | Danh sách kiểm tra dưới đây | Bạn |
| Sau buổi | Dọn dữ liệu "THỬ DEMO" (D4), đổi mật khẩu ADMIN, QT001 (D3), ghi góp ý vào `TASKS.md`, mở khoá bản | Bạn và Claude |

### Kiểm tra 30 phút trước giờ demo

- [ ] `https://seedgw.vinaseed.com.vn/api/health` ra `"status":"ok"`.
- [ ] 5 dịch vụ `seedgw-postgres`, `seedgw-redis`, `seedgw-minio`, `seedgw-web`, `seedgw-worker` đều Running.
- [ ] Trang Lỗi hệ thống không có lỗi mới trong ngày.
- [ ] 3 cửa sổ trình duyệt đã đăng nhập đúng tài khoản, các tab của mục 4 đã mở và tải xong, không có cảnh báo chứng chỉ.
- [ ] Ngay trước khi chiếu trang có ảnh: tải lại trang (link ảnh hết hạn sau 15 phút).
- [ ] Điện thoại: đã mở app 2 lần sau bản cập nhật gần nhất, đăng nhập KD001, pin trên 80%, vị trí bật, có 4G, đang chiếu lên màn hình.
- [ ] Hàng Chờ gửi trên app đang trống.
- [ ] Video dự phòng và slide mở sẵn.
