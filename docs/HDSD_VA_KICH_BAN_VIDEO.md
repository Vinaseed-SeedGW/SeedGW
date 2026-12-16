# Hướng dẫn sử dụng SeedGW và Kịch bản Video HDSD

Tài liệu kèm theo hai phương án HDSD đã tích hợp trực tiếp vào phần mềm **SeedGW** (Phòng ĐMST&CĐS, Vinaseed):

- **Phương án 2 (Hướng dẫn tương tác trực tiếp):** Tự hiện đúng **một lần** cho mỗi tài khoản khi lần đầu vào từng trang trên Website (`Check-in`, `Tổng hợp`, `Bản đồ`, `Hỗ trợ`, `Hồ sơ`, `Quản trị`) và lần đầu mở App điện thoại (`Hôm nay`, `Lịch sử`, `Tôi`). Hệ thống ghi nhận trên máy chủ ngay lúc hiện (bảng `guide_views`), nên tải lại trang, đóng giữa chừng, đổi máy, đổi trình duyệt hay cài lại app đều không hiện lại. Sau đó chỉ xem được khi người dùng tự bấm nút **Hướng dẫn** ở góc phải thanh xanh (Web), trang Hướng dẫn sử dụng, hoặc nút Hướng dẫn ở thanh tiêu đề / tab **Tôi** (App).
- **Phương án 1 (Video HDSD toàn bộ thao tác):** Tệp video dựng bằng `node scripts/tao-video-hdsd.mjs`, lưu tại `apps/web/public/hdsd/` (chỉ tải được sau khi đăng nhập) và phát trực tiếp kèm mục lục tua nhanh tại trang `/kinh-doanh/huong-dan`.

## Mục lục và lời đọc thuyết minh Video HDSD (92 giây, 8 phần)

| Phần | Mốc thời gian | Nội dung màn hình | Lời đọc gợi ý (nếu lồng tiếng thêm) |
|---|---|---|---|
| 1. Giới thiệu và Đăng nhập | `00:00 - 00:10` | Màn đăng nhập SeedGW, đổi mật khẩu lần đầu và Đồng ý chia sẻ vị trí | Chào mừng Anh/Chị đến với SeedGW. Đăng nhập bằng mã nhân viên và mật khẩu được cấp cho cả App điện thoại và Website. Lần đầu sử dụng, vui lòng đổi mật khẩu và xác nhận Đồng ý chia sẻ vị trí để bắt đầu check-in. |
| 2. App: Chụp ảnh Check-in | `00:10 - 00:23` | Tab Hôm nay, nút Chụp ảnh check-in, Điểm gần tôi, ảnh in giờ và địa chỉ | Tại tab Hôm nay, chạm Chụp ảnh check-in hoặc chọn sẵn điểm trong Điểm gần tôi. Ảnh chụp tự động in ngày giờ, toạ độ và địa chỉ thực tế. Chọn đúng nơi ghé thăm, thêm ghi chú nếu cần rồi bấm Lưu check-in. Lượt đầu ngày sẽ tự bật ghi hành trình GPS. |
| 3. App: Đồng bộ và Kết thúc ngày | `00:23 - 00:34` | Check-in khi mất mạng, nút Kết thúc ngày, thẻ Gửi lên máy chủ | Khi đi vùng sóng yếu, Anh/Chị vẫn check-in bình thường, dữ liệu lưu an toàn trên máy và tự gửi khi có mạng. Không vuốt tắt app khi đang ghi. Cuối ngày bấm Kết thúc ngày và kiểm tra mục Gửi lên máy chủ báo Đã gửi hết. |
| 4. App: Lịch sử và Tab Tôi | `00:34 - 00:45` | Tab Lịch sử 18 tháng, Tab Tôi: Quyền vị trí Luôn cho phép, Hỗ trợ, Hướng dẫn | Tab Lịch sử lưu toàn bộ lượt check-in trong 18 tháng kèm km từng chặng và ảnh chụp 45 ngày. Tại tab Tôi, hãy giữ Quyền vị trí ở mức Luôn cho phép để vết GPS không bị đứt khi tắt màn hình. Có thể gửi Hỗ trợ hoặc bấm Hướng dẫn sử dụng để xem lại bất cứ lúc nào. |
| 5. Web: Danh sách Check-in | `00:45 - 00:57` | Trang `/kinh-doanh/check-in`: 3 KPI, tìm kiếm, lọc ngày, lọc cờ, Xuất Excel, Xem ảnh | Trên website SeedGW, trang Check-in hiển thị 3 chỉ số cộng dồn theo bộ lọc. Anh/Chị có thể tìm theo tên hoặc mã nhân viên, lọc Từ ngày - Đến ngày, lọc riêng dòng có cờ nghi vấn, bấm Xem ảnh thực tế, Xem hành trình hoặc Xuất Excel. |
| 6. Web: Bản đồ hành trình | `00:57 - 01:08` | Trang `/kinh-doanh/ban-do`: chọn đơn vị, nhân viên, ngày, tuyến GPS 1-2-3 | Mở mục Bản đồ, chọn Đơn vị, Nhân viên và Ngày cần kiểm tra. Hệ thống vẽ tuyến di chuyển GPS và đánh số các điểm check-in 1, 2, 3 theo thứ tự. Bấm từng điểm trong Lộ trình check-in để phóng tới đúng vị trí và xem ảnh. |
| 7. Web: Trang Tổng hợp | `01:08 - 01:21` | Trang `/kinh-doanh/tong-hop`: bộ lọc kỳ, 4 KPI, Hôm nay, biểu đồ, Xếp hạng | Trang Tổng hợp giúp nắm nhanh bức tranh đi thị trường: 4 thẻ KPI tự động so với kỳ trước, khối Hôm nay cho biết ai đã đi và ai chưa check-in, biểu đồ xu hướng theo ngày, khung giờ phổ biến, cờ nghi vấn, bản đồ phủ và bảng Xếp hạng xuất Excel đầy đủ. |
| 8. Hỗ trợ, Quản trị và Hướng dẫn | `01:21 - 01:32` | Trang `/kinh-doanh/ho-tro`, nút Hướng dẫn góc phải, thông tin liên hệ | Khi cần trợ giúp gấp hãy nhắn Zalo hoặc gọi điện ngay tại trang Hỗ trợ, hoặc gửi phiếu kèm ảnh chụp màn hình để theo dõi tiến độ. Bất cứ lúc nào cần xem lại hướng dẫn từng phần, bấm nút Hướng dẫn ở góc phải thanh xanh. Liên hệ Phòng ĐMST&CĐS: dmst-cds@vinaseed.com.vn, SĐT 0982109295. |

## Dựng lại video khi giao diện thay đổi

Chạy lệnh sau từ thư mục gốc mã nguồn (yêu cầu máy có Chrome hoặc Edge):

```powershell
node scripts/tao-video-hdsd.mjs
```

Video đầu ra được ghi tự động vào `apps/web/public/hdsd/` và tự nhận diện ngay ở trang `/kinh-doanh/huong-dan`.
