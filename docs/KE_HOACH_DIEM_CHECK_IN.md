# Kế hoạch: đổi Đại lý, Khách hàng thành Điểm check-in (07/12/2026)

Người dùng yêu cầu 07/12/2026 để giảm nguy cơ lộ dữ liệu. Các điểm đã chốt:

1. Đại lý và Khách hàng gộp hẳn thành **Điểm check-in**, không còn gọi là đại lý hay khách hàng, không còn loại điểm.
2. Không chia điểm theo người phụ trách hay đơn vị phụ trách.
3. Mỗi điểm chỉ hiện **tên, địa chỉ, toạ độ**. Số điện thoại, tên chủ, mã số thuế, cấp, diện tích, cây trồng không hiện và không xuất Excel nữa. Dữ liệu cũ vẫn giữ trong CSDL (không xoá).
4. Nhân viên **chỉ thấy điểm gần** vị trí của mình trên app. Danh sách đầy đủ trên web chỉ Quản trị xem.
5. Bỏ phần **Tuyến viếng thăm**.
6. Độ phủ tính theo check-in: số điểm khác nhau nhân viên, đơn vị đã ghé.
7. Điểm cũ chưa có toạ độ: lấy toạ độ từ địa chỉ qua dịch vụ bản đồ.

## Số liệu lúc lập kế hoạch

- 15.807 đại lý (15.737 đang hoạt động), **chỉ 1 điểm có toạ độ**; 9.449 đang gán nhân viên.
- 1 khách hàng, 15 lượt check-in, 3 điểm trong tuyến, 6 đề xuất đại lý mới; đều là dữ liệu thử.

## Các phần làm

### P0. Thử lấy toạ độ từ địa chỉ (làm trước, báo kết quả rồi mới chạy hết)

- Dùng Vietmap (đã có khoá, đang dùng để đổi toạ độ ra địa chỉ). Google Maps cần khoá và tài khoản trả phí riêng.
- Lấy mẫu 50 điểm ở nhiều tỉnh, đo: bao nhiêu điểm ra toạ độ, toạ độ có đúng tỉnh, xã trong địa chỉ không, số lượt gọi Vietmap.
- Địa chỉ cũ trước sáp nhập 01/07/2025 có thể ra sai hoặc chỉ tới mức xã.

### P1. Dữ liệu và quyền

- Migration không phá dữ liệu: thêm nguồn toạ độ của điểm (`CHECK_IN`, `GEOCODED`, `MANUAL`); chuyển khách hàng thành điểm; lượt check-in loại Khách hàng chuyển sang điểm tương ứng.
- Bỏ phạm vi theo người, đơn vị khỏi điểm. Quyền xem danh sách điểm chỉ còn ở Quản trị.
- Cột người phụ trách, đơn vị phụ trách, số điện thoại, chủ, mã số thuế, cấp giữ trong CSDL nhưng không đọc ra giao diện, API app, Excel.

### P2. Web

- Kinh doanh: bỏ mục Đại lý, Khách hàng, Tuyến viếng thăm (cả Cần duyệt phần Tuyến).
- Quản trị › **Điểm check-in**: danh sách, chi tiết, thêm, nhập Excel (tên, địa chỉ, toạ độ), Điểm mới chờ duyệt, Duyệt toạ độ, Trùng (theo tên, địa chỉ, khoảng cách 100 m thay cho số điện thoại, mã số thuế). Bỏ tab Số điện thoại, gán nhân viên hàng loạt.
- Báo cáo check-in và Bản đồ: cột Điểm chỉ ghi tên điểm; bỏ cột, bộ lọc Loại điểm.
- Dashboard, Tổng quan: độ phủ theo số điểm đã ghé; bỏ chỉ số theo cấp, đại lý chưa gán nhân viên, hoàn thành tuyến.

### P3. App (gửi bản cập nhật OTA)

- Check-in: chọn trong **điểm gần** (bán kính và số điểm tối đa đặt ở Tham số) hoặc **Điểm mới** (tự đặt tên, gửi duyệt như Đại lý mới hiện nay nhưng chỉ tên, địa chỉ, toạ độ).
- Điểm chưa lấy được toạ độ ở P4: cho gõ ít nhất 3 ký tự, tối đa 10 kết quả, chỉ trong tỉnh đang đứng.
- Đổi "Đại lý gần tôi" thành "Điểm gần tôi". Bỏ màn Khách hàng, Tuyến hôm nay, nhắc check-in theo tuyến.
- Máy chủ lọc điểm gần theo toạ độ gửi lên và giới hạn số lần hỏi để không dò được cả danh sách.

### P4. Lấy toạ độ cho toàn bộ điểm

- Job trong worker, gọi chậm theo giới hạn Vietmap, thử lại, ghi log, chạy lại không gọi trùng điểm đã có toạ độ.
- Toạ độ từ địa chỉ ghi nguồn `GEOCODED`. Lần check-in đầu tại điểm đó vẫn tạo đề xuất toạ độ thật như hiện nay.
- Với toạ độ `GEOCODED`, không gắn cờ Xa điểm theo bán kính thường (toạ độ ước lượng có thể lệch vài trăm mét).

### P5. Tài liệu

- Ghi quyết định vào `DESIGN_BRIEF.md`, sửa tên gọi và trang trong `INFORMATION_ARCHITECTURE.md`, từ vựng trong `AGENTS.md`, cập nhật `TASKS.md` và trang tiến độ.
- Trong code vẫn dùng model `Dealer` (bảng `dealers`) làm nơi lưu điểm ở đợt này để giảm rủi ro; đổi tên model là việc riêng nếu cần.

## Chưa làm, chỉ ghi lại

- Bảng tuyến, khách hàng giữ nguyên trong CSDL. Xoá hẳn là migration phá dữ liệu, phải hỏi người dùng.
- Phần FAST (đang tạm bỏ) trước đây ghép khách hàng FAST với đại lý. Khi nối lại FAST cần thiết kế lại phần này.
