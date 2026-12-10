# Information Architecture: SeedGW

Ngày: 2026-11-09, cập nhật 2026-11-13 · Dựa trên: DESIGN_BRIEF.md · Task tương ứng: TASKS.md v4

> **Cập nhật 10/12/2026 (A13, yêu cầu của bạn):** web bỏ menu trái, dùng **menu trên cùng** trên thanh xanh, chữ 17 px: **Check-in** `/kinh-doanh/check-in` (danh sách), **Bản đồ** `/kinh-doanh/ban-do`, **Tổng hợp** `/kinh-doanh/tong-hop`, **Hỗ trợ** `/kinh-doanh/ho-tro`; mọi vai trò đều có cả bốn mục. Không dùng chữ "Báo lỗi" trên web: trang người gửi là **Hỗ trợ**, trang xử lý là **Hộp hỗ trợ**. Góc phải là tên người dùng, bấm mở menu thả xuống **Quản trị hệ thống** (chỉ hiện khi vai trò có ít nhất một trang quản trị), **Hồ sơ của tôi** `/kinh-doanh/ho-so`, **Đăng xuất**. Trong khu `/quan-tri` có thêm thanh trắng "Quản trị hệ thống" với 4 menu thả xuống theo nhóm: Người dùng (Tài khoản, Cơ cấu tổ chức, Đồng ý dữ liệu), Điểm check-in (Danh sách, Điểm mới, Duyệt toạ độ, Điểm trùng), Cấu hình (Tham số), Hệ thống (Hộp hỗ trợ, Nhật ký, Lỗi hệ thống); mục và nhóm hiện theo quyền nên Quản trị đơn vị chỉ thấy phần của mình. Tổng hợp: Quản lý trở lên xem phạm vi của mình như cũ (mặc định từ đầu tháng); Nhân viên xem số của bản thân (lượt, số ngày đi, km, cờ, biểu đồ theo ngày, giờ check-in, bản đồ), mở lần đầu là hôm nay, có nút Hôm nay, 7 ngày qua, Tháng này. Bản đồ của Nhân viên mở sẵn hành trình của mình. Trang Hỗ trợ có thẻ Zalo, Điện thoại, Email kèm hình tượng trưng (`/ho-tro/*.svg`), số và địa chỉ đặt ở Quản trị › Tham số › Hỗ trợ, trường trống thì ẩn thẻ; dưới là form gửi yêu cầu và Yêu cầu tôi đã gửi. Dưới 1024 px menu chính thành ngăn kéo mở bằng nút ba gạch; thanh Quản trị cuộn theo trang. Link cũ `?tab=ban-do`, `?tab=tong-hop`, `/kinh-doanh/bao-loi` tự chuyển sang trang mới. App điện thoại chưa đổi theo đợt này.
>
> **Cập nhật 09/12/2026 (quyết định 37, A12):** SeedGW tối giản, chỉ phục vụ check-in. **Bỏ Hub**: đăng nhập vào thẳng `/kinh-doanh/check-in`, `/hub` chuyển về đó. Check-in có 3 tab Danh sách, Bản đồ, **Tổng hợp** `?tab=tong-hop`; Dashboard, Báo cáo, Tổng quan chuyển về tab Tổng hợp. Ẩn Cần duyệt, Chỉ tiêu, Thông báo, Vai trò và quyền, Vùng và tỉnh, Lịch vụ, Kết nối, Tính năng. Hỗ trợ đổi tên thành **Báo lỗi**. Còn 4 vai trò: Nhân viên, Quản lý (thấy nhân viên được gán, nhiều tầng), Quản trị đơn vị, Quản trị hệ thống. Menu theo vai trò ở `docs/KE_HOACH_TOI_GIAN_CHECK_IN.md` mục 4. Các mục dưới đây nói về Hub, Dashboard, Tuyến, Chỉ tiêu là phần đang ẩn, bật lại được bằng cờ.
>
> **Cập nhật 14/11/2026 (quyết định 30):** bỏ bộ phận Trao đổi, Hub còn **Kinh doanh, Quản trị**. Hỗ trợ chia theo vai trò: trên web, Cán bộ nhân viên dùng **nút nổi Hỗ trợ** ở góc dưới bên phải mọi trang; Quản trị đơn vị và Quản trị hệ thống xử lý ở trang **Quản trị › Hỗ trợ** `/quan-tri/ho-tro`. Trên app, Hỗ trợ là một màn hình riêng mở từ tab Tôi.
>
> **Cập nhật 14/11/2026 (quyết định 29):** Trao đổi chỉ còn giữa CBNV và quản trị, gộp Tin nhắn và Báo lỗi thành một trang **Hỗ trợ** `/trao-doi/ho-tro`.
>
> **Cập nhật 13/11/2026 (quyết định 28):** bỏ bộ phận CSKH, thêm bộ phận **Trao đổi** (tin nhắn nội bộ, báo lỗi hệ thống); còn 3 vai trò Quản trị hệ thống, Quản trị đơn vị, Cán bộ nhân viên, chức danh ghi ở hồ sơ tài khoản; đại lý đồng bộ 2 chiều với FAST, có trang Đồng bộ FAST trong Quản trị.
>
> **Cập nhật 13/11/2026 (DESIGN_BRIEF quyết định 27):** đợt này không làm đơn hàng. Đã bỏ khỏi cấu trúc: Cần duyệt, Đơn hàng, Tạo đơn, Tồn kho, Đồng bộ FAST (đơn hàng), Sản phẩm, Kho, Bảng giá, Quy trình duyệt, tab Đơn hàng trên app. FAST chỉ dùng để đọc công nợ đại lý và doanh số Thực bán. Dashboard tính từ check-in, đại lý và Thực bán.

Tài liệu này là **nguồn duy nhất** về cấu trúc trang, điều hướng, tên gọi và chỉ số dashboard. Brief và Tasks tham chiếu về đây.

## 0. Quyết định cấu trúc

| Câu hỏi | Quyết định |
|---|---|
| Sau đăng nhập đi đâu? | **Từ A12 (09/12/2026): vào thẳng trang Check-in**, không qua Hub. Trước đó: **Luôn qua Hub**, kể cả người chỉ có quyền 1 bộ phận. Ngoại lệ: bấm link từ thông báo/Mattermost thì tới thẳng trang đó (chưa đăng nhập → đăng nhập → tới trang đó). |
| Hub có mấy bộ phận? | **2**: Kinh doanh · Quản trị (quyết định 30). Hỗ trợ không phải bộ phận: nhân viên dùng nút nổi, quản trị dùng trang trong Quản trị. "Tổng quan điều hành" là lối vào riêng cho người có quyền, không phải bộ phận thứ 4. |
| Menu sâu mấy cấp? | **Tối đa 2 cấp** trong bộ phận: nhóm (chỉ là nhãn, không bấm được) → trang. Chi tiết của một đối tượng dùng **tab**, không thêm cấp menu. |
| Dashboard đặt ở đâu? | `/tong-quan` cho người được cấp quyền; Dashboard trong Kinh doanh; thống kê yêu cầu hỗ trợ trong Quản trị › Hỗ trợ. Mỗi người chỉ thấy số trong phạm vi của mình. |
| "Số lượng hàng bán" tính thế nào? | Chỉ có *Thực bán* (hoá đơn trên FAST, trừ hàng trả lại). Đợt này không có Đặt hàng. |
| Đại lý, Khách hàng (A11, 07/12/2026)? | **Gộp thành Điểm check-in**, không chia theo người hay đơn vị phụ trách, chỉ hiện tên, địa chỉ, toạ độ. Danh sách đầy đủ chỉ ở Quản trị; nhân viên chỉ thấy điểm gần mình trên app. Bỏ Tuyến viếng thăm. Kế hoạch ở `docs/KE_HOACH_DIEM_CHECK_IN.md` |
| Có chỉ tiêu kế hoạch không? | **Có**: giao theo kỳ × đơn vị hoặc nhân viên × nhóm sản phẩm; dashboard hiện % hoàn thành. |

### Việc chính theo tần suất và trang dùng nhiều nhất

| Vai trò | Việc thường xuyên nhất (giảm dần) | Trang dùng ~80% thời gian |
|---|---|---|
| Nhân viên kinh doanh | Check-in đại lý, khách hàng, điểm khác → xem tuyến hôm nay → gửi yêu cầu hỗ trợ khi vướng → xem chỉ tiêu của mình | **Hôm nay** (app điện thoại) |
| Quản lý | Như NVKD → xem check-in, bản đồ, dashboard của nhóm (cấp dưới trực tiếp) → duyệt Tuyến, Chỉ tiêu của nhóm (A10b) | **Dashboard** |
| Lãnh đạo đơn vị | Dashboard và Tổng quan của đơn vị → duyệt cuối Tuyến, Chỉ tiêu (A10b) → xem báo cáo | **Dashboard** |
| Quản trị đơn vị | Xem báo cáo ghé thăm → duyệt toạ độ, đại lý mới → lập tuyến → xử lý yêu cầu hỗ trợ của đơn vị → tài khoản trong đơn vị | **Check-in** |
| Quản trị hệ thống | Tài khoản, vai trò → danh mục đại lý, đồng bộ FAST → yêu cầu hỗ trợ được chuyển lên → tham số, kết nối | **Tài khoản** |

## 1. Site Map (web)

Trang có dấu `*` là bổ sung so với plan trước.

- Đăng nhập `/login`
  - Quên mật khẩu* `/quen-mat-khau`
  - Đổi mật khẩu lần đầu* `/doi-mat-khau`
  - Đồng ý chia sẻ vị trí* `/dong-y-vi-tri` (sau đăng nhập, khi chưa đồng ý bản câu chữ hiện tại)
- **Hub** `/hub`
- **Tổng quan điều hành*** `/tong-quan`
- Thông báo* `/thong-bao`
- Đồng ý của tôi* `/dong-y-cua-toi` (25/11/2026: tình trạng, đồng ý hoặc rút lại, sổ đồng ý của chính mình; giấy xác nhận in được `/giay-xac-nhan-dong-y/[id]`; kiểm chứng mã `/kiem-chung-dong-y?ma=`; mở được cả khi đã rút lại)
- Tài khoản của tôi* `/toi`
- Không có quyền* `/403`

- **Kinh doanh** `/kinh-doanh` (chuyển tới trang đích theo vai trò)
  - Tổng quan
    - Dashboard `/kinh-doanh/dashboard`
    - Cần duyệt* `/kinh-doanh/can-duyet` (tab: Chờ tôi duyệt · Đã xử lý · Tất cả trong phạm vi; chi tiết: `/kinh-doanh/can-duyet/[ma]`)
  - Đối tác
    - Chỉ tiêu* `/kinh-doanh/chi-tieu`
    - (A11, 07/12/2026: bỏ Đại lý, Khách hàng, Tuyến viếng thăm khỏi Kinh doanh. Điểm check-in chỉ xem ở Quản trị)
  - Thị trường
    - Check-in `/kinh-doanh/check-in` (báo cáo ghé thăm, chỉ xem; tab Danh sách: ảnh, km theo đường đi và theo GPS, xuất Excel theo mẫu cự ly di chuyển, cờ nghi vấn; tab Bản đồ `?tab=ban-do&nhan-vien=&ngay=`: hành trình một nhân viên một ngày)
  - Đối soát
    - Báo cáo `/kinh-doanh/bao-cao`


- **Quản trị** `/quan-tri` (Quản trị đơn vị vào Hỗ trợ, Quản trị hệ thống vào Tài khoản)
  - Tiếp nhận
    - Hỗ trợ `/quan-tri/ho-tro` (nhóm `?xem=can-xu-ly|toi-nhan|dang-mo|tat-ca`, lọc `?trang-thai= ?loai= ?muc-do= ?cap=don-vi|he-thong ?han=qua-han ?q=`), chi tiết: `/quan-tri/ho-tro/[ma]` (danh sách bên trái từ 1024 px), Thống kê `/quan-tri/ho-tro/thong-ke?tu-ngay=&den-ngay=` (T1 tới T5, 18/11/2026; mặc định 30 ngày gần nhất)
  - Người dùng
    - Tài khoản `/quan-tri/tai-khoan`, chi tiết: `/quan-tri/tai-khoan/[id]`
    - Vai trò và quyền `/quan-tri/vai-tro`
    - Cơ cấu tổ chức `/quan-tri/co-cau-to-chuc`
    - Đồng ý dữ liệu `/quan-tri/dong-y` (25/11/2026: tình trạng đồng ý chia sẻ vị trí của từng tài khoản trong phạm vi, lọc `?trang-thai=da-dong-y|da-rut|chua-tra-loi ?q=`, xuất Excel, mở giấy xác nhận)
  - Danh mục
    - Điểm check-in: **một mục trên menu, các phần là tab** (A11, 07/12/2026, thay mục Đại lý). Mỗi tab giữ đường dẫn và quyền riêng, chỉ hiện tab người dùng mở được; số việc chờ hiện trên tab và cộng vào mục trên menu. Mỗi điểm chỉ hiện tên, địa chỉ, toạ độ và nguồn toạ độ (check-in, ước lượng từ địa chỉ, nhập tay).
      - Danh sách `/quan-tri/diem-check-in`, chi tiết: `/quan-tri/diem-check-in/[id]`, thêm: `/quan-tri/diem-check-in/tao-moi`, nhập Excel (tên, địa chỉ, toạ độ): `/quan-tri/diem-check-in/nhap-excel`
      - Điểm mới `/quan-tri/diem-check-in/diem-moi` (đề xuất từ app kèm ảnh, vị trí lúc chụp, tên và địa chỉ; điểm có thể trùng theo tên, địa chỉ, trong 100 m; Duyệt tạo điểm, Trùng gắn lượt check-in vào điểm có sẵn, Từ chối kèm lý do)
      - Duyệt toạ độ `/quan-tri/diem-check-in/duyet-toa-do` (đề xuất toạ độ thật từ lần check-in đầu tại điểm chưa có toạ độ hoặc mới có toạ độ ước lượng)
      - Điểm trùng `/quan-tri/diem-check-in/trung` (theo tên, địa chỉ, khoảng cách 100 m)
  - Quy định
    - Lịch vụ* `/quan-tri/lich-vu` (Đông Xuân, Hè Thu, Vụ Mùa… dùng làm kỳ báo cáo)
    - Vùng và tỉnh `/quan-tri/vung-tinh` (K7, 23/11/2026; 34 tỉnh, vùng canh tác của từng tỉnh, số đại lý, đơn vị phụ trách; tỉnh phụ trách của đơn vị sửa ở Cơ cấu tổ chức)
    - Tham số `/quan-tri/tham-so`
  - Hệ thống
    - Kết nối `/quan-tri/ket-noi` (FAST: cấu hình, Kiểm tra kết nối, đồng bộ danh mục khách hàng 5 phút một lần, Đồng bộ ngay, lịch sử và dòng lỗi; không còn Mattermost, công nợ và Thực bán tạm hold từ 19/11/2026)
    - Nhật ký `/quan-tri/nhat-ky`

- **API (không có giao diện)**
  - Cho FAST/HRM: `/api/v1/*`, tài liệu: `/api/docs`
  - Cho app điện thoại: `/api/mobile/*`
  - Webhook: `/api/webhooks/zalo`, `/api/webhooks/mattermost`

### Site Map app điện thoại

- Đăng nhập / Đăng ký thiết bị
- Tab **Hôm nay**: nút Check-in (mở máy ảnh trong app; chọn điểm gần, tìm theo tên từ 3 ký tự hoặc đề xuất Điểm mới) · Điểm gần tôi · trạng thái ghi hành trình kèm nút Kết thúc ngày · điểm gần nhất chưa ghé hôm nay · số check-in chờ gửi (A11 bỏ tab Tuyến và phần tuyến hôm nay)
- Tab **Lịch sử**: toàn bộ check-in của tôi (18 tháng, ảnh 45 ngày) theo tháng và ngày, ảnh, ghi chú, km từng chặng, tổng km trong ngày, xuất Excel. Có mạng lấy từ máy chủ, mất mạng lấy trên máy, lượt chưa gửi gắn nhãn Chờ gửi
- Tab **Tôi**: hồ sơ, thiết bị, Hỗ trợ, quyền vị trí, rút lại đồng ý chia sẻ vị trí, đăng xuất, thông tin kỹ thuật, chân trang. Quản lý và Lãnh đạo đơn vị có thêm mục Cần duyệt (A10b)

### Quy tắc "một hồ sơ, nhiều lối vào"

Trong plan trước, đại lý xuất hiện ở cả Kinh doanh và Quản trị mà không rõ quan hệ. Quy tắc mới:

| Đối tượng | Lối vào | Khác nhau ở |
|---|---|---|
| Đại lý | Kinh doanh (làm việc hằng ngày) · Quản trị (quản lý danh mục) | Quản trị có thêm: gộp trùng, gán nhân viên hàng loạt, nhập Excel, tab Đồng bộ FAST |
| Khách hàng | Kinh doanh | Một lối vào trong đợt này |

Dữ liệu chỉ có một bản; mọi lối vào dùng chung component `DealerProfile` / `CustomerProfile`. URL theo bộ phận đang đứng để menu trái luôn đúng ngữ cảnh. Quyền kiểm tra theo từng trang và từng thao tác, không chỉ theo bộ phận.

## 2. Navigation Model

- **Cấp 0 — Hub**: 3 ô bộ phận (ẩn ô không có quyền) + lối vào Tổng quan điều hành (nếu có quyền).
- **Điều hướng chính**: menu trái của từng bộ phận. Kinh doanh 8 trang chia 4 nhóm; Quản trị 9 trang chia 5 nhóm (thêm nhóm Tiếp nhận có trang Hỗ trợ). Nhóm là nhãn cố định, không thu gọn được, để người dùng luôn thấy đủ.
- **Điều hướng phụ**: tab trong trang chi tiết. Breadcrumb từ cấp bộ phận.
- **Điều hướng tiện ích** (thanh trên): chuyển bộ phận (quay về Hub hoặc sang bộ phận khác) · tìm kiếm Ctrl+K · chuông thông báo · tài khoản của tôi.
- **Hiển thị có điều kiện**: mục nào không có quyền thì ẩn hẳn. Badge số việc chờ trên nút nổi Hỗ trợ (trả lời chưa đọc, với nhân viên), trên Quản trị › Hỗ trợ (yêu cầu chờ xử lý) và toạ độ, đại lý mới chờ duyệt.
- **Web trên điện thoại/tablet**: dưới 1024px menu trái thành ngăn kéo. Quản trị › Hỗ trợ 2 cột thu thành 1 cột theo bước (danh sách yêu cầu → chi tiết và trao đổi). Nút nổi Hỗ trợ dời sát góc (cách mép 16 px), trang chừa khoảng trống cuối để nút không che chân trang. Bảng dữ liệu ẩn bớt cột phụ.
- **App điện thoại**: 4 tab dưới cùng (Hôm nay, Tuyến, Lịch sử, Tôi); màn hình **Hỗ trợ** riêng mở từ đầu tab Tôi, tab Tôi có số đỏ khi quản trị trả lời; nút nổi Hỗ trợ ở góc dưới bên phải cả 4 tab, ngay trên thanh tab (quyết định 32), không hiện khi mở máy ảnh check-in; thông báo đẩy (M7): bấm thông báo mở đúng màn (Hỗ trợ, Cần duyệt, Tuyến, Hôm nay), tab Tôi có dòng Thông báo; không có menu trái, không có Hub (app chỉ phục vụ công việc ngoài thị trường).

### Trang đích khi bấm ô bộ phận

| Vai trò | Kinh doanh | Quản trị | Hỗ trợ |
|---|---|---|---|
| Nhân viên kinh doanh | Dashboard (số của tôi) | không có | Nút nổi ở mọi trang web và mọi tab trên app |
| Quản lý | Dashboard (nhóm của tôi) | không có | Như NVKD |
| Lãnh đạo đơn vị | Dashboard (đơn vị và đơn vị con) | không có | Như NVKD |
| Quản trị đơn vị | Check-in | Hỗ trợ (hộp chung của đơn vị) | Trang Quản trị › Hỗ trợ; nút nổi có lối vào hộp chung và gửi yêu cầu của mình tới Quản trị hệ thống (quyết định 32) |
| Quản trị hệ thống | Dashboard | Tài khoản | Trang Quản trị › Hỗ trợ (yêu cầu được chuyển lên); nút nổi là lối vào trang này, kèm số chờ xử lý và quá hạn |

## 3. Dashboard và chỉ số

### 3.1 Bộ lọc chung

Thời gian: ô **Từ ngày, Đến ngày** dd/mm/yyyy (25/11/2026 thay các nút và ô chọn kỳ; Đến ngày trống là tới hôm nay; nhập ngược thì đổi chỗ; tối đa 366 ngày; mặc định từ ngày 1 tháng này; khoảng trọn tháng thì vẫn so % chỉ tiêu tháng) · đơn vị · nhân viên · cấp đại lý · nhóm sản phẩm (chỉ cho Thực bán). Bộ lọc nằm trên URL để gửi link được. Phạm vi dữ liệu tự áp theo vai trò ở phía máy chủ.

Mọi khối số hiện **"cập nhật lúc hh:mm"**. Mọi khối bấm được để đi tới danh sách đã lọc tương ứng.

### 3.2 Dashboard Kinh doanh `/kinh-doanh/dashboard`

| Khu vực | Nội dung |
|---|---|
| **Hàng số chính** | Số lượt ghé thăm · **Độ phủ đại lý** (đại lý được ghé ÷ đại lý đang hoạt động) · Nhân viên đã check-in hôm nay · Tổng km đi thị trường · Doanh số Thực bán và % chỉ tiêu (khi nối FAST) |
| **Thị trường** | Lượt ghé thăm theo ngày, tuần, tháng · theo loại điểm (đại lý, khách hàng, điểm khác) · tỉ lệ hoàn thành tuyến · km bình quân mỗi lượt · check-in có cờ nghi vấn |
| **Đại lý** | **Đại lý lâu chưa ghé thăm quá N ngày** · đại lý chưa có toạ độ · đại lý chưa gán nhân viên · độ phủ theo vùng và theo cấp |
| **Nhân viên** | Bảng xếp hạng theo số lượt, độ phủ, km · nhân viên chưa check-in trong ngày làm việc |
| **Thực bán và công nợ** (khi nối FAST) | Thực bán theo tháng và vụ so với chỉ tiêu và cùng kỳ · theo nhóm sản phẩm · top đại lý · tổng công nợ · đại lý vượt hạn mức |

Theo vai trò: **Cán bộ nhân viên** thấy số của mình và đại lý mình phụ trách. **Quản trị đơn vị** thấy đơn vị và đơn vị con, có thêm bảng xếp hạng nhân viên. **Quản trị hệ thống** thấy toàn công ty và so sánh giữa các đơn vị.

### 3.3 Tổng quan điều hành `/tong-quan`

Một màn hình, không cuộn trên màn 1440px: Độ phủ đại lý · Lượt ghé thăm · Nhân viên đã check-in hôm nay · Thực bán so với chỉ tiêu · Công nợ · Yêu cầu hỗ trợ quá hạn; so sánh các đơn vị; danh sách **"Cần chú ý"** (vùng độ phủ thấp, đại lý lâu chưa ghé, đại lý vượt hạn mức, lỗi đồng bộ FAST kéo dài, Báo lỗi mức chặn công việc quá hạn).

### 3.5 Định nghĩa chỉ số

| Chỉ số | Cách tính | Nguồn | Độ mới |
|---|---|---|---|
| Số lượt ghé thăm | Số check-in trong kỳ và phạm vi đang chọn, theo giờ chụp ảnh | SeedGW | Gần như tức thì |
| Độ phủ đại lý | Số đại lý **khác nhau** có ≥ 1 check-in trong kỳ ÷ số đại lý đang hoạt động trong phạm vi | SeedGW | ≤ 15 phút |
| Đại lý lâu chưa ghé thăm | Đại lý đang hoạt động, check-in gần nhất cách quá N ngày (N đặt ở Tham số) | SeedGW | ≤ 15 phút |
| Tổng km đi thị trường | Tổng Khoảng cách (km) theo đường đi; chưa có thì dùng Khoảng cách theo GPS | SeedGW | ≤ 15 phút |
| Tỉ lệ hoàn thành tuyến | Điểm đã check-in ÷ điểm trong kế hoạch | SeedGW | ≤ 15 phút |
| Sản lượng thực bán | Số lượng trên hoá đơn bán **trừ hàng trả lại**, quy ra kg, theo ngày hoá đơn | FAST | Theo chu kỳ đồng bộ (15 đến 60 phút) |
| Doanh thu thực bán | Tiền hàng sau chiết khấu, chưa VAT, trừ hàng trả lại | FAST | Như trên |
| % hoàn thành chỉ tiêu | Thực bán ÷ Chỉ tiêu của kỳ và phạm vi đang chọn | FAST + SeedGW | Như trên |

Quy tắc tính:
- Số liệu gắn với **đơn vị và nhân viên tại thời điểm phát sinh** (check-in lưu đơn vị lúc check-in), nên đổi vùng hay đổi người phụ trách không làm sai số quá khứ.
- *Thực bán* phụ thuộc FBO cung cấp dữ liệu hoá đơn. Không có API thì tạm nhập file Excel xuất từ FAST.

## 4. Content Hierarchy

### Hub
1. Ô bộ phận kèm số việc chờ — mục đích chính của trang là chọn nơi làm việc
2. Lối vào Tổng quan điều hành (nếu có quyền) — lãnh đạo vào số liệu nhanh nhất
3. Việc cần làm của tôi — đơn chờ duyệt, phiếu được giao
4. Thông báo gần đây — thông tin phụ

### Hồ sơ đại lý
1. Mã, tên, trạng thái đồng bộ, nhân viên phụ trách
2. Công nợ / hạn mức và sản lượng kỳ này
3. Tab chi tiết

### Dashboard Kinh doanh
1. Hàng số chính — trả lời "kỳ này thế nào"
2. Biểu đồ Thực bán so với Chỉ tiêu và Cùng kỳ — trả lời "đang đi đúng hướng không"
3. Đại lý cần chú ý và top đại lý — chỗ có thể hành động
4. Đơn hàng, công nợ, thị trường

### Báo cáo ghé thăm (Check-in)
1. Bộ lọc: khoảng ngày, nhân viên, đơn vị, loại điểm. Nút Xuất Excel
2. Bảng check-in theo cột của mẫu Excel cự ly di chuyển, thêm Tên đại lý và Ghi chú; cờ nghi vấn; ảnh khi chọn dòng
3. Tổng số lượt và tổng km theo bộ lọc
4. Bản đồ các điểm của một nhân viên trong một ngày, nối theo thứ tự giờ

### Hôm nay (app điện thoại)
1. Nút Check-in — việc chính khi đi thị trường
2. Điểm cần thăm tiếp theo
3. Chỉ tiêu tháng của tôi
4. Số check-in chờ gửi

## 5. User Flows

### Đăng nhập và vào việc
1. Người dùng đăng nhập → tới Hub.
   - Lần đầu → đổi mật khẩu trước.
   - Chưa đồng ý chia sẻ vị trí → trang đồng ý; Không đồng ý vẫn vào web, không hỏi lại trong phiên.
2. Hub hiện ô bộ phận được phép và số việc chờ.
3. Bấm ô → tới trang đích theo vai trò.
   - Từ link thông báo → bỏ qua Hub, tới thẳng đối tượng.

### Đề xuất đại lý mới (M10, làm 20/11/2026; đổi người duyệt 25/11/2026)
1. Nhân viên bấm Check-in → chụp ảnh tại cửa hàng → chọn Điểm khác, tick Đây là đại lý mới → điền tên, số điện thoại, địa chỉ (điền sẵn địa chỉ lúc chụp), chủ cửa hàng, mã số thuế, cấp gợi ý (mặc định Cấp 3), ghi chú → Gửi đề xuất.
   - Đề xuất đi cùng một lượt check-in loại Điểm khác, nên có ảnh, toạ độ, giờ máy chủ và được tính vào km trong ngày.
   - App mất mạng → lưu trên máy, có mạng mới gửi; gửi lại không tạo trùng. Phần đề xuất sai thì máy chủ bỏ, check-in vẫn lưu.
2. Màn duyệt hiện đại lý có thể trùng (cùng số điện thoại của đại lý hoặc chủ đại lý, cùng mã số thuế, trong 100 m) để người duyệt xem, không chặn.
3. Người duyệt một bước là Quản lý trực tiếp nếu đơn vị có cấp Quản lý, không thì Lãnh đạo đơn vị (chuỗi như Tuyến, Chỉ tiêu; đổi cơ cấu thì đề xuất đang chờ tự chuyển người). Duyệt ở Kinh doanh › Cần duyệt, tab Đại lý mới, hoặc trên app ở Cần duyệt (tab Tôi, chỉ Duyệt giữ nguyên thông tin hoặc Từ chối). Quản trị đơn vị chỉ xem ở Quản trị › Đại lý mới; Quản trị hệ thống duyệt thay ở đó.
   - Người có quyền duyệt (Quản lý, Lãnh đạo đơn vị) tự đề xuất thì tạo đại lý luôn, người đề xuất phụ trách; trùng số điện thoại hoặc mã số thuế với đại lý có sẵn thì tự gắn lượt check-in vào đại lý đó.
   - **Duyệt**: chỉnh tên, số điện thoại, địa chỉ, cấp, tỉnh, nhân viên phụ trách (mặc định người đề xuất); đơn vị là đơn vị của người đề xuất (Quản trị hệ thống duyệt thay thì chọn được) → tạo đại lý với toạ độ lúc chụp; lượt check-in thành lượt ghé thăm đại lý mới.
   - **Trùng**: chọn đại lý có sẵn → lượt check-in gắn vào đại lý đó, không tạo đại lý mới.
   - **Từ chối**: lý do 5 tới 500 ký tự.
   - Người duyệt nhận thông báo đẩy khi có đề xuất mới. Nhân viên nhận thông báo kết quả, xem ở Kinh doanh › Đại lý › Đại lý đề xuất `/kinh-doanh/dai-ly/de-xuat` (theo phạm vi: nhân viên thấy của mình; tìm, lọc trạng thái, ngày chụp).
4. Đại lý mới chưa có mã FAST. Khi nối FAST hai chiều (S10): cấp mã theo dải `DL` và tạo khách hàng trên FAST đúng mã đó.
   - FAST không cho ghi qua API → kế toán tạo tay trên FAST, lần đồng bộ sau tự ghép theo mã.

### Check-in và báo cáo ghé thăm
1. App: bấm Check-in → máy ảnh trong app mở, khung ngắm hiện giờ và vị trí → chụp → chọn Đại lý, Khách hàng (gợi ý điểm gần nhất) hoặc Điểm khác (tự đặt tên).
   - Cách thứ hai: bấm **Đại lý gần tôi** → danh sách đại lý mình phụ trách, gần nhất lên đầu, có số mét → bấm một đại lý → máy ảnh mở với đại lý đã chọn sẵn.
   - Từ lượt check-in đầu ngày, app ghi hành trình 5 giây một lần cho tới khi bấm Kết thúc ngày hoặc tới giờ tự dừng.
2. Nhân viên nhập Ghi chú (bắt buộc nếu không tại đại lý) → lưu trên máy → gửi khi có mạng.
   - Đại lý, khách hàng ngoài bán kính → bắt nhập lý do, gắn cờ, vẫn ghi nhận.
   - Đại lý chưa có toạ độ → so tên phố trong địa chỉ lúc chụp với địa chỉ trong danh mục, khác phố thì gắn cờ; lần check-in đầu tạo đề xuất toạ độ, Quản trị đơn vị duyệt ở Quản trị › Đại lý, tab Duyệt toạ độ.
   - Gõ tên tay đúng tên một đại lý mình phụ trách → máy chủ tự gắn đại lý.
3. Máy chủ lấy địa chỉ và tính km từ điểm check-in trước trong cùng ngày, theo đường đi thực tế và theo GPS.
4. Nhân viên xem lịch sử của mình trên app; quản lý xem nhân viên mình quản lý ở Báo cáo ghé thăm.
5. Lọc theo ngày, nhân viên, đơn vị → xuất Excel → kế toán đơn vị dùng để tính công.

### Tuyến theo tuần hoặc theo ngày (S8, 17/11/2026)
1. Quản trị đơn vị chọn Kiểu tuyến của đơn vị ở Cơ cấu tổ chức (nút Trưởng đơn vị, kiểu tuyến): Theo tuần (mặc định) hoặc Theo ngày.
2. NVKD mở tab Tuyến trên app → Đăng ký, xem tuyến → chọn kỳ (tuần này, tuần sau; hoặc hôm nay tới 7 ngày tới) → thêm đại lý mình phụ trách cho từng ngày, tối đa 30 điểm → sắp thứ tự bằng Lên, Xuống hoặc Sắp theo đường gần nhất → Lưu nháp trên máy hoặc Gửi duyệt.
   - Nộp sau hạn ở Tham số (tuyến tuần: giờ đặt sẵn ngày thứ Sáu tuần trước; tuyến ngày: hôm trước) vẫn nhận, phiếu gắn nhãn Nộp muộn.
3. Phiếu mã `TV00001` đi luồng duyệt chung (Quản lý nếu có, rồi Lãnh đạo đơn vị). Sửa tuyến đã duyệt phải duyệt lại, tuyến cũ vẫn hiệu lực trong lúc chờ.
4. Tuyến đã duyệt hiện ở đầu tab Tuyến và mục Điểm cần thăm ở tab Hôm nay: điểm theo thứ tự, Đã ghé khi có check-in tại đại lý trong ngày, nút Check-in và Chỉ đường mở Google Maps (khoảng 10 điểm mỗi đường dẫn, đại lý chưa có toạ độ dùng địa chỉ). Check-in ngoài tuyến vẫn ghi nhận.
5. Web (18/11): Tuyến của tôi có nút Đăng ký tuyến, Sửa tuyến mở trang đăng ký giống app (chọn ngày, tìm đại lý, Lên, Xuống, Sắp theo đường gần nhất, Gửi duyệt) và nút rút lại; Trong phạm vi lọc theo tuần, xem tỉ lệ hoàn thành (điểm đã ghé trên điểm trong kế hoạch tới hôm nay).

### Chỉ tiêu tháng tự đăng ký và phê duyệt (K3a, A10b, 17/11/2026)
1. NVKD (và Quản lý, Lãnh đạo đơn vị nếu muốn) đăng ký chỉ tiêu tháng ở `/kinh-doanh/chi-tieu` tab Chỉ tiêu của tôi hoặc trên app (thẻ Chỉ tiêu ở tab Hôm nay): lượt ghé thăm, số đại lý được ghé, Thực bán (kg). Chỉ đăng ký hoặc sửa được tháng này và tháng sau; tháng đã qua chỉ xem.
2. Gửi duyệt tạo phiếu mã `CT00001`. Đơn vị bật Có cấp Quản lý và NVKD có Quản lý trực tiếp: phiếu qua Quản lý rồi Lãnh đạo đơn vị (Trưởng đơn vị). Không có thì lên thẳng Trưởng đơn vị. Lãnh đạo đơn vị tự đăng ký thì tự duyệt. Một người giữ cả hai bước thì bước sau tự qua.
3. Người duyệt mở Cần duyệt (web hoặc tab Tôi trên app) → Duyệt, hoặc Trả lại kèm lý do 5 đến 500 ký tự. Trên web chọn nhiều phiếu để duyệt một lần.
   - Trả lại: người gửi thấy lý do, sửa rồi gửi lại từ đầu (giữ mã phiếu, tăng lần gửi).
   - Rút lại: người gửi rút được khi chưa ai duyệt.
   - Đổi Trưởng đơn vị, Quản lý trực tiếp, Có cấp Quản lý hoặc khoá tài khoản người duyệt: phiếu đang chờ tự chuyển sang người duyệt mới, ghi vào nhật ký phiếu.
4. Sửa chỉ tiêu đã duyệt tạo bản đề nghị mới, phải duyệt lại; trong lúc chờ, chỉ tiêu đã duyệt vẫn có hiệu lực.
5. % hoàn thành tính theo chỉ tiêu đang hiệu lực và check-in trong tháng (lượt ghé thăm, số đại lý khác nhau); Thực bán có % khi nối FAST. Quản lý, Lãnh đạo xem chỉ tiêu nhân viên ở tab Trong phạm vi.
6. Quản trị đơn vị chỉ xem tab Tất cả trong phạm vi của Cần duyệt để hỗ trợ, không duyệt.
7. Quản trị hệ thống làm thay được mọi bước (18/11, quyền `sales.approval.override`): duyệt thay, trả lại thay, rút lại thay mọi phiếu đang chờ (mở phiếu từ tab Tất cả); đăng ký, sửa thay tuyến (nút Đăng ký tuyến thay nhân viên, Sửa thay) và chỉ tiêu (Đăng ký chỉ tiêu thay nhân viên, Sửa thay) của nhân viên. Phiếu đứng tên nhân viên, đi đúng luồng duyệt của nhân viên đó; nhật ký ghi rõ làm thay. Quản lý, Lãnh đạo đơn vị không sửa thay.

## 6. Naming Conventions

| Khái niệm | Nhãn trên giao diện | Ghi chú |
|---|---|---|
| Tên phần mềm (quyết định 34) | **SeedGW** | Tiêu đề tab web, màn đăng nhập app, tên dưới biểu tượng. Phần mềm cũ gọi là **hệ thống cũ**, ví dụ "Mã hệ thống cũ" |
| Không gian làm việc cấp Hub | **Bộ phận** | Chỉ 2: Kinh doanh, Quản trị |
| Trao đổi giữa CBNV và quản trị | **Hỗ trợ**, mỗi lần gửi là một **Yêu cầu** | Loại: Hỏi đáp, Báo lỗi, Góp ý. Không gọi là "ticket" |
| Quản trị chuyển yêu cầu cho cấp trên | **Chuyển lên** | |
| Năm vai trò (quyết định 31) | **Quản trị hệ thống**, **Quản trị đơn vị**, **Lãnh đạo đơn vị**, **Quản lý**, **Nhân viên kinh doanh** | Chức danh là thông tin hồ sơ, không phải vai trò. Lãnh đạo đơn vị là Trưởng đơn vị; Quản lý thấy cấp dưới trực tiếp (phạm vi "Nhóm của tôi") |
| Miền/Vùng/Khu vực trong cơ cấu | **Đơn vị** | Không gọi là "bộ phận" |
| Vùng canh tác (Đồng bằng sông Hồng, Tây Nguyên...) | **Vùng** | Chỉ dùng cho nhóm tỉnh theo vùng canh tác (K7), ở trang Vùng và tỉnh, Lịch vụ và bộ lọc Vùng |
| Nơi nhân viên đến làm việc và check-in (A11, 07/12/2026 gộp Đại lý và Khách hàng) | **Điểm check-in** | Không gọi là đại lý hay khách hàng trên giao diện; chỉ có tên, địa chỉ, toạ độ |
| Bên mua và nhận hoá đơn, có mã FAST | **Đại lý** | Có trường Loại: Cấp 1, Cấp 2, Tổ chức. Từ A11 không hiện trên giao diện, chỉ dùng lại khi nối FAST |
| Mã KH trên FAST | **Mã đại lý** | Một mã duy nhất |
| Mã ở hệ thống cũ | **Mã cũ** | Chỉ để tra cứu |
| Nông dân, HTX, hộ không có mã FAST | **Khách hàng** | Không dùng từ này cho đại lý. Từ A11 đã gộp vào Điểm check-in |
| Giao dịch bán | **Đơn hàng** | Không viết tắt là "đơn" trong nhãn |
| Ghi nhận có mặt tại một điểm | **Check-in** | Điểm là Điểm check-in hoặc Điểm khác (A11) |
| Nơi check-in không phải đại lý hay khách hàng | **Điểm khác** | Nhân viên tự đặt tên điểm |
| Việc đã làm hoặc lý do tại điểm | **Ghi chú** | Bắt buộc nếu không check-in tại đại lý |
| Quãng đường từ điểm check-in trước theo đường thật | **Khoảng cách (km)** | Theo mẫu Excel cự ly di chuyển |
| Độ dài vết GPS từ điểm trước | **Khoảng cách theo GPS (km)** | |
| Trang check-in trên web | **Báo cáo ghé thăm** | Đường dẫn vẫn là `/kinh-doanh/check-in` |
| Yêu cầu của khách cần xử lý | **Phiếu** | Để tham khảo, chưa làm trong đợt này (quyết định 28) |
| Chuỗi tin với một khách | **Hội thoại** | |
| Mục tiêu được giao | **Chỉ tiêu** | Luôn là con số kế hoạch |
| Thước đo hiển thị | **Chỉ số** | Không gọi là "KPI" trên giao diện |
| Hoá đơn FAST trừ hàng trả lại | **Thực bán** | |
| Khối lượng | **Sản lượng** | Đơn vị kg/tấn |
| Mùa vụ làm kỳ báo cáo | **Vụ** | |
| Điểm check-in có ít nhất một check-in trong kỳ | **Điểm được ghé** | A11: độ phủ là số điểm khác nhau đã ghé, không tính tỉ lệ trên điểm phụ trách |

## 7. Component Reuse Map

| Component | Dùng ở | Khác biệt |
|---|---|---|
| `AppShell` (compound) | Mọi trang sau Hub | Menu theo bộ phận truyền qua `children`; màu chung theo `BRAND.md` |
| `HubLayout` | Hub | Không có menu trái |
| `AppFooter` | Mọi trang web | Dạng đầy đủ ở Đăng nhập và Hub, dạng gọn trong bộ phận. Xem `BRAND.md` §5 |
| `ExecutiveShell` | `/tong-quan` | Thanh trên + nút về Hub, không menu trái |
| `DataTable` (compound) | Mọi danh sách | Cột, bộ lọc, thao tác theo trang |
| `FormSheet` / `FormPage` | Form ngắn / form dài | Hai variant tường minh |
| `DealerProfile` | Kinh doanh, Quản trị | Tab theo quyền và lối vào |
| `CustomerProfile` | Kinh doanh | |
| `DashboardGrid`, `MetricTile`, `ChartCard`, `DashboardFilters` | 3 dashboard và Báo cáo | Khối theo vai trò; mỗi khối một `<Suspense>` |
| `SyncBadge` | Đại lý, Kết nối | Trạng thái đồng bộ từ FAST |
| `MapView` / `MapPicker` | Check-in, Hồ sơ đại lý | Tải bằng `next/dynamic` |
| `SupportButton` | Mọi trang web của mọi tài khoản (Hub và các bộ phận); app có `SupportFab` ở cả 4 tab | 3 biến thể theo vai trò: người gửi, Quản trị đơn vị, Quản trị hệ thống (quyết định 32); không có trên trang đăng nhập, máy ảnh check-in và màn mở chồng trên app |
| `SupportThread` (compound) | Khung của nút nổi, trang Quản trị › Hỗ trợ, màn hình Hỗ trợ trên app | Thu thành 1 cột dưới 1024px |

## 8. Content Growth Plan

| Nội dung | Tốc độ tăng | Cách xử lý |
|---|---|---|
| Check-in, Yêu cầu hỗ trợ | Liên tục | Phân trang phía máy chủ, mặc định lọc kỳ gần nhất, có tìm kiếm |
| Ảnh check-in (~90–180 GB/năm) | Liên tục | Nén trên máy; chính sách lưu ảnh gốc theo thời hạn cần chốt |
| Tin trao đổi trong yêu cầu | Liên tục | Tải dần khi cuộn; tự xoá sau 18 tháng như check-in |
| Số liệu dashboard | Liên tục | Bảng tổng hợp theo ngày, không tính trực tiếp từ dữ liệu gốc |
| Nhật ký hệ thống, nhật ký đồng bộ | Liên tục, nhanh | Chia bảng theo tháng; giữ ngắn hạn phần nội dung request |
| Đại lý, Khách hàng | Vừa | Tìm không dấu, lọc đơn vị, phạm vi theo vai trò |
| Sản phẩm, Kho, Vai trò, Ca | Gần như cố định | Không cần xử lý đặc biệt |
| Bộ phận trên Hub | Có thể thêm | Hub đọc cấu hình, thêm bộ phận không phải sửa bố cục |
| Trang trong Kinh doanh | Có thể thêm | Thêm vào nhóm sẵn có; quá 5 trang một nhóm thì tách nhóm |

## 9. URL Strategy

- Mẫu: `/{bo-phan}/{tai-nguyen}/{dinh-danh}`; tiếng Việt không dấu, chữ thường, nối bằng `-`.
- Trang tạo mới: `/tao-moi` (từ khoá dành riêng, mã không được trùng).
- Định danh: Yêu cầu hỗ trợ (và Đơn hàng, Phiếu ở đợt sau) dùng **mã** (`[ma]`) vì mã không đổi và dễ đọc qua điện thoại. Đại lý, Khách hàng, Tài khoản dùng **`[id]`** vì mã đại lý có thể đổi nếu phải dùng phương án dự phòng.
- Tham số truy vấn: `?q=` tìm kiếm · `?trang=` · `?sap-xep=` · `?tab=` · bộ lọc thời gian dùng chung: `?tu-ngay=yyyy-mm-dd&den-ngay=yyyy-mm-dd` (Dashboard, Báo cáo, Tổng quan, Thống kê Hỗ trợ, Check-in, Nhật ký, Đại lý đề xuất; `?ky=` cũ vẫn đọc được), `?don-vi=`, `?nhom=`, `?nguon=dat-hang|thuc-ban`.
- Mọi trạng thái lọc nằm trên URL để gửi link và tải lại đúng trạng thái.
- API đánh số phiên bản qua đường dẫn (`/api/v1`); thay đổi phá vỡ tương thích → `/api/v2`.
