# Kế hoạch A11: đổi Đại lý, Khách hàng thành Điểm check-in (07/12/2026)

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

### P0. Thử lấy toạ độ từ địa chỉ (xong 07/12/2026)

Đã thử 50 điểm ngẫu nhiên ở 34 tỉnh (đủ các tỉnh có điểm, thêm 15 điểm) qua Vietmap, không lỗi, không bị chặn lượt gọi.

| Cách | Kết quả |
|---|---|
| Tìm theo cột tỉnh, huyện, xã cũ (`legacy_admin_area`), chỉ nhận khi đúng xã | **45/50 điểm** có toạ độ đúng xã cũ, 23 điểm trong đó ra được tới đường, số nhà cùng xã |
| Tìm theo địa chỉ ghi tay (`address`) bản v3 | 49/50 ra toạ độ, 40/48 đúng xã; phần lớn ca sai là địa chỉ và cột xã cũ của đại lý mâu thuẫn nhau |
| Tìm bản v4 (tự đổi sang tỉnh, xã mới) | Tỉnh mới khớp 48/48, nhưng toạ độ đặt giữa xã mới sau sáp nhập, lệch 2 đến 9 km ở 17/50 điểm. Không dùng v4 để lấy toạ độ |

- 5 điểm không lấy được: 3 điểm địa chỉ chỉ tới huyện hoặc không có cột xã cũ, 2 điểm tên xã Vietmap không có. 914 điểm chưa có tỉnh cũng không có cột xã cũ, nhiều khả năng phần lớn không lấy được. Ước tính khoảng 90% trong 15.737 điểm đang hoạt động sẽ có toạ độ.
- Độ chính xác: phần lớn là **tâm xã cũ**, có thể lệch 1 đến 5 km so với điểm thật ở vùng nông thôn; điểm ra được tới đường gần hơn nhưng vẫn là ước lượng.
- Số lượt gọi: 2 lượt mỗi lần tìm (tìm, rồi lấy toạ độ), tối đa 4 lượt mỗi điểm, ước khoảng 45.000 lượt cho toàn bộ. Cần xem gói Vietmap còn đủ lượt trước khi chạy P4.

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

### P4. Lấy toạ độ cho toàn bộ điểm (code xong 07/12/2026, 9fcf34d)

- Cách làm theo kết quả P0: (1) tìm bằng tỉnh, huyện, xã cũ, nhận khi Vietmap trả đúng xã; (2) nếu địa chỉ ghi tay có đường, số nhà thì tìm thêm bằng địa chỉ, kết quả cùng xã thì lấy toạ độ này vì gần hơn; (3) không khớp thì để trống, app dùng ô tìm theo tên.
- Job trong worker, gọi chậm theo giới hạn Vietmap, thử lại, ghi log, chạy lại không gọi trùng điểm đã có toạ độ.
- Toạ độ từ địa chỉ ghi nguồn `GEOCODED`. Lần check-in đầu tại điểm đó vẫn tạo đề xuất toạ độ thật như hiện nay.
- Với toạ độ `GEOCODED`, không gắn cờ Xa điểm (toạ độ ước lượng có thể lệch vài km); danh sách điểm gần trên app dùng bán kính rộng hơn cho các điểm này, đặt ở Tham số.

Kết quả làm:

- Job `geocode-points` trong worker (`apps/worker/src/geocode-points.ts`), chạy 15 phút một lần, mỗi lần tối đa 12 phút, mỗi lượt gọi cách nhau 400 ms, bị Vietmap chặn theo phút (HTTP 429) thì chờ 20 đến 60 giây. Không có `VIETMAP_API_KEY` thì không chạy. Sai khoá (HTTP 401, 403) hoặc Vietmap lỗi 3 lần liền thì dừng lần chạy, ghi lỗi vào lịch sử job; điểm đang dở chưa đánh dấu nên lần sau thử lại.
- Mỗi điểm chỉ thử một lần (`geocode_attempted_at`), chỉ ghi khi điểm vẫn chưa có toạ độ. Khớp xã theo tên; huyện cũ khác tên (đã đổi tên, sáp nhập, ghi sai) thì nhận khi cùng tỉnh.
- Thử trên bản sao dữ liệu 07/12: **51/60 điểm** có toạ độ (85%). 9 điểm còn lại chủ yếu là địa chỉ chỉ tới huyện, cột xã cũ chỉ có tỉnh, hoặc địa chỉ không có tên xã. Lần chạy đầu trên CDSV2 (15:15 ngày 07/12, gọi cách 120 ms) có toạ độ 49/58 điểm rồi bị Vietmap chặn theo phút; gọi lại ngay thì được, nên là giới hạn theo phút, không phải hết lượt trong ngày. Sau khi giãn ra 400 ms, khoảng 15.700 điểm chạy hết trong khoảng 8 giờ, tối đa khoảng 60.000 lượt gọi Vietmap.
- **Sửa lại 07/12, 17:05**: nhận định "giới hạn theo phút" ở trên chưa đúng. Tới 15:45 đã xét 595 điểm (514 có toạ độ), sau đó `search/v3` trả HTTP 429 cho mọi lượt, kể cả lượt đầu sau hơn 1 giờ nghỉ; `reverse/v4` cùng khoá vẫn trả 200. Vậy khoá có hạn mức riêng cho lượt tìm, khoảng 1.200 lượt tìm thì hết. Còn 15.140 điểm. Cần xem trên trang quản lý Vietmap hạn mức này tính theo ngày hay theo tháng: theo ngày thì job tự chạy tiếp khi hết hạn chặn, khoảng 25 ngày mới xong; theo tháng thì cần gói lớn hơn hoặc khoá khác.
- Job hệ thống không ghi Nhật ký thao tác theo từng điểm; số điểm đã thử, đã có toạ độ ghi ở lịch sử job trong worker.

### P5. Tài liệu

- Ghi quyết định vào `DESIGN_BRIEF.md`, sửa tên gọi và trang trong `INFORMATION_ARCHITECTURE.md`, từ vựng trong `AGENTS.md`, cập nhật `TASKS.md` và trang tiến độ.
- Trong code vẫn dùng model `Dealer` (bảng `dealers`) làm nơi lưu điểm ở đợt này để giảm rủi ro; đổi tên model là việc riêng nếu cần.

## Chưa làm, chỉ ghi lại

- Bảng tuyến, khách hàng giữ nguyên trong CSDL. Xoá hẳn là migration phá dữ liệu, phải hỏi người dùng.
- Phần FAST (đang tạm bỏ) trước đây ghép khách hàng FAST với đại lý. Khi nối lại FAST cần thiết kế lại phần này.
- Commit 9c661f7 ghi nhầm mã A9 (trùng A9 Tham số hệ thống). Mã đúng của việc này là **A11**.
