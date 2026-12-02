# Rà giao diện SeedGW (Đợt 0)

Rà ngày 25/11/2026 trên máy dev, tài khoản Quản trị hệ thống, ở 1024 px và 375 px, theo bộ quy tắc của skill ui-ux-pro-max (không chạy được công cụ tra cứu của skill vì máy không có Python, nên dùng thẳng danh sách quy tắc và danh sách kiểm tra). Màu, font giữ theo BRAND.md.

## Đo tràn ngang ở 375 px

27 trang trong menu, cả Hub, Thông báo, Thêm khách hàng: không trang nào tràn ngang (chiều rộng trang bằng 375).

## Đã sửa trong lượt này

| Vấn đề | Nơi | Cách sửa |
|---|---|---|
| Danh sách có 9 ô lọc xếp lởm chởm, chiếm hết màn hình đầu trên điện thoại | Mọi bảng dùng `DataTable` | Dưới 768 px gọn lại sau nút Bộ lọc kèm số bộ lọc đang bật; mở ra thì xếp 2 cột đều |
| Câu báo bảng trống nằm trong vùng cuộn ngang, bị cắt mất chữ | Mọi bảng dùng `DataTable` | Đưa câu báo ra ngoài vùng cuộn |
| Đường dẫn vị trí trên thanh trên chỉ còn "H..." ở 375 px | Thanh trên các bộ phận | Ẩn dưới 640 px, tên bộ phận vẫn hiện ở nút chuyển bộ phận |
| Tổng quan điều hành thiếu ô tìm nhanh và chuông thông báo | `/tong-quan` | Thêm như các trang khác |
| Bảng Khách hàng chật ở 1024 px, cột cây trồng xuống dòng từng chữ | `/kinh-doanh/khach-hang` | Cột Đại lý hay mua, Phụ trách hiện từ 1280 px; cột cây trồng rộng tối thiểu |
| Ô Người phụ trách có cả "Tôi phụ trách" lẫn tên mình | Thêm, sửa khách hàng | Bỏ tên mình khỏi danh sách |
| Bộ lọc Dashboard xếp so le trên điện thoại | `/kinh-doanh/dashboard` | Lưới 2 cột, ô chọn rộng đều |

## Còn lại, làm ở Đợt 2

| Ưu tiên | Vấn đề | Nơi |
|---|---|---|
| Cao | Chưa có mẫu đầu trang thống nhất (tiêu đề, mô tả, nút chính, khoảng cách) | Mọi trang |
| Cao | Trạng thái trống chỉ là một dòng chữ, chưa có hướng dẫn bước tiếp theo | Bảng danh sách |
| Cao | App: chưa rà được trên điện thoại thật (vùng bấm, cỡ chữ lớn, vùng an toàn) | App Expo |
| Vừa | Nhãn trạng thái ở các trang dùng màu, cỡ chưa đồng nhất | Check-in, Hỗ trợ, Cần duyệt, Đại lý mới |
| Vừa | Thẻ chỉ số Dashboard, Tổng quan chưa có dấu tăng giảm bằng biểu tượng, chỉ có chữ | Dashboard, Tổng quan |
| Vừa | Form dài chưa có tóm tắt lỗi khi gửi nhiều lỗi | Tài khoản, Đại lý, Tham số |
| Thấp | Chữ "Đăng xuất" chiếm chỗ trên thanh trên ở điện thoại | Thanh trên |

## Đã hoàn thành ở Đợt 2 (01/12/2026, nhánh `d7-truy-cap-da-man-hinh`)

| Hạng mục | Nơi | Kết quả |
|---|---|---|
| Gộp nhãn trạng thái về một component dùng chung | `@seedgw/ui/status-badge` (`StatusBadge`) và toàn bộ các trang Hỗ trợ, Cần duyệt, Đại lý, Đại lý mới, Duyệt toạ độ, Check-in, Tài khoản, Thiết bị, Đồng ý dữ liệu, Kết nối FAST, Tính năng hệ thống | Thống nhất bo góc, cỡ chữ, đệm và 5 tông màu theo `BRAND.md`, không mã màu cứng |
| Mẫu đầu trang thống nhất | `@seedgw/ui/page-header` (`PageHeader`) | Áp dụng cho các trang danh sách chính (Đại lý, Khách hàng, Check-in, Báo cáo, Tài khoản, Hỗ trợ, Kết nối, Lỗi hệ thống, Thông báo), nút thao tác tự xuống dòng ở 375 px |
| Trạng thái trống có hướng dẫn bước tiếp theo | `@seedgw/ui/data-table` (`DataTable.Body`) | Tự hiện gợi ý và nút **Xoá bộ lọc** khi danh sách trống do đang lọc/tìm kiếm; hỗ trợ `emptyHint` và `emptyAction`; thêm `scope="col"` cho mọi cột tiêu đề |
| Khả năng truy cập (WCAG 2.1 AA) | `AuthPageLayout`, `/dong-y-vi-tri`, `/403`, `/hub`, `ConfirmDialog`, `tech-theme.css` | Bổ sung `SkipLink` và `main#noi-dung-chinh` cho mọi trang đăng nhập/đồng ý/403; sửa lề `ConfirmDialog` trên 375 px (`w-[calc(100%-2rem)]`); gắn `aria-hidden` cho chấm trang trí; bổ sung focus-visible rõ trên nền xanh hero Hub |
| Đo tự động 42 trang web ở 4 cỡ màn hình | Chrome headless (`1440, 1024, 768, 375 px`) trên CSDL tạm cô lập | 42/42 trang không tràn ngang ở cả 4 cỡ (168 tổ hợp), đúng 1 `h1`, có `SkipLink` và `main#noi-dung-chinh`, 0 nút/link thiếu nhãn, 0 input thiếu label, 0 ảnh thiếu `alt`, 0 lỗi HTTP 5xx |
| Rà code app cho cỡ chữ lớn nhất (1,6x) | `today-tab.tsx`, `history-tab.tsx`, `today-route.tsx`, `target-figures.tsx`, `dealer-picker.tsx` | Bổ sung `flexWrap: 'wrap'` và `minWidth: 160` cho 5 hàng ngang dễ bị ép chữ ở cỡ chữ lớn; kiểm tra không có nút/văn bản nào cố định `height` gây cắt chữ |

## Kịch bản kiểm thử còn lại trên điện thoại thật (cỡ chữ lớn nhất)

Đã thử ngày 02/12/2026 trên điện thoại thật với cỡ chữ lớn nhất, cả 6 màn không lỗi. Khi cầm máy Android/iPhone, bật cỡ chữ hệ thống lên mức **Lớn nhất** (Android: Cài đặt -> Màn hình -> Cỡ chữ lớn nhất; iOS: Trợ năng -> Chữ lớn hơn -> kéo tối đa) và đi qua 6 màn:
1. Đăng nhập: đủ ô nhập, nút Đăng nhập không bị che.
2. Tab Hôm nay: thẻ ghi hành trình + nút Kết thúc ngày, dòng Chỉ tiêu tháng, Tuyến hôm nay + nút Check-in không đè/cắt chữ.
3. Máy ảnh check-in: dải thông tin in lên ảnh giữ đúng tỉ lệ khung ảnh (`allowFontScaling={false}`), không phóng vỡ.
4. Chọn Đại lý / Khách hàng / Đề xuất đại lý mới: tên và khoảng cách tự xuống dòng, vùng bấm dễ chạm.
5. Tab Lịch sử: tiêu đề ngày và thẻ check-in không tràn ngang.
6. Tab Tôi: Cần duyệt, Hỗ trợ, Đồng ý của tôi, Rút lại đồng ý, chân trang đủ khoảng trống phía trên nút nổi Hỗ trợ.

## Đã thử chức năng Đợt 1 trên trình duyệt

- Hub: số chờ và mục Việc cần làm, khối Tổng quan điều hành, Thông báo gần đây.
- Ctrl+K: mở, gõ tìm ra đại lý theo phạm vi, Esc đóng.
- Khách hàng: thêm (số điện thoại tự chuẩn hoá, chọn đại lý hay mua), sửa cây trồng, lọc theo cây trồng; nhật ký ghi đủ Thêm và Sửa.
- Thông báo: trang trống hiện đúng. Chưa thử khi có thông báo vì tài khoản dev chưa nhận thông báo nào.
- Truy cập chéo (đăng nhập thay KD001): hồ sơ khách hàng của người khác ra 404, trang tài khoản ra 403, ô Người phụ trách chỉ có chính mình.
