# Báo cáo hiệu năng và cấu hình vận hành (D5)

Ngày đo: 01/12/2026
Môi trường đo (mục 3.1, 3.2): máy chủ CDSV2 (Windows Server 2022, 4 vCPU, 8 GB RAM, PostgreSQL 16, Redis, MinIO chạy dịch vụ Windows), đo trên CSDL tạm cô lập `seedgw_loadtest` (15.800 đại lý, 20 tài khoản thử tải, đã xoá sạch sau khi đo).

## 1. Quy mô thiết kế (300 đến 400 người dùng)

Theo `.design/seedgw/CHECK_IN_PLAN.md` §2:

| Đại lượng | Ước tính khi chạy đủ 300 NVKD |
|---|---|
| Lượt check-in mỗi tháng | khoảng 42.000 dòng (18 tháng khoảng 756.000 dòng) |
| Điểm GPS mỗi ngày (5 giây/điểm khi di chuyển) | khoảng 660.000 đến 800.000 dòng |
| Điểm GPS mỗi tháng | khoảng 17 triệu dòng (giữ 45 ngày) |
| Lưu lượng gửi lô điểm GPS (60 giây/lần) | khoảng 5 request/giây (cao điểm buổi sáng 15 đến 30 request/giây) |
| Danh mục đại lý | khoảng 15.819 đại lý |

## 2. Các giải pháp đã triển khai

1. **Chia bảng `track_points` theo tháng** (`20261125160000_track_points_by_month`):
   - Phân vùng `RANGE (recorded_at)` kèm bảng mặc định `track_points_default` cho máy lệch giờ.
   - Worker tạo sẵn bảng tháng hiện tại và 2 tháng kế tiếp lúc khởi động và lúc 02:00 mỗi đêm (`ensureTrackPointPartitions`).
   - Dọn dữ liệu quá hạn lúc 02:00 mỗi đêm (`purgeExpiredTrackingData`): bỏ thẳng bảng tháng nằm trọn trước mốc 45 ngày (`DROP TABLE`), xoá dòng lẻ quá 45 ngày, xoá phiên ghi quá 45 ngày, xoá check-in quá 18 tháng theo lô 5.000 dòng, xoá nhật ký lỗi quá 90 ngày.
   - MinIO tự đặt quy tắc hết hạn trong `ensureBucket()`: ảnh `check-ins/` tự xoá sau 45 ngày, tệp `support/` tự xoá sau 548 ngày.
2. **Bổ sung chỉ mục truy vấn nóng** (`20261201100000_perf_indexes`):
   - `check_ins_updated_at_idx` trên `check_ins(updated_at DESC)` và tối ưu `touchedVisitDays()` lọc trực tiếp `updated_at >= since`.
   - `check_ins_missing_address_idx` (partial index `WHERE address IS NULL`) cho job quét địa chỉ 10 phút/lần.
   - `track_sessions_started_at_idx` trên `track_sessions(started_at)` cho job dọn phiên ghi 45 ngày.
   - `dealers_status_lat_lng_idx` trên `dealers(status, lat, lng)` cho API tìm đại lý gần tôi theo ô 20 km.
   - `user_roles_role_id_idx`, `mobile_refresh_tokens_device_id_idx`, `mobile_refresh_tokens_expires_at_idx`.
3. **Tối ưu đường dẫn nóng API app**:
   - Bộ đệm 30 giây trong bộ nhớ cho Tham số hệ thống (`readSystemSettings`, `readSettingValue`), tự xoá khi lưu Tham số; trang quản trị Tham số vẫn đọc tươi (`{ fresh: true }`).
   - Bộ đệm 30 giây cho ánh xạ `roleId -> { dataScope, permissions }` trong `requireMobileUser`, tự xoá khi sửa vai trò/quyền; trạng thái hoạt động tài khoản (`isActive`, `sessionVersion`) và trạng thái thiết bị (`ACTIVE`/`REVOKED`) vẫn đọc trực tiếp mỗi request để khoá tài khoản hoặc thu hồi máy có hiệu lực ngay.
   - Giảm ghi trùng bảng `mobile_devices`: chỉ cập nhật `isRooted`/`integrityCheckedAt` khi trạng thái thay đổi hoặc đã quá 1 giờ.

## 3. Kết quả thử tải thực tế

### 3.1. Thử tải mức CSDL (25/11/2026, 6,48 triệu điểm GPS trên CSDL riêng)
- Đọc vết 1 nhân viên trong 1 ngày: **15 đến 25 ms**.
- Ghi lô 100 điểm GPS: **12 ms**.
- Bỏ 1 bảng tháng (3,24 triệu điểm): **75 ms**.

### 3.2. Thử tải HTTP end-to-end có đăng nhập JWT (01/12/2026 trên CDSV2)
Lệnh chạy: `scripts/load-test-mobile.mjs` với 20 luồng đồng thời, 30 giây, lô 20 điểm GPS/request, trên bản production standalone kết nối CSDL tạm 15.800 đại lý (`connection_limit=20`).

| Endpoint | Thành công | Lỗi | Tốc độ (req/s) | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `POST /api/mobile/auth/login` | 20 | 0 | - | 68 | 104 | 171 | 171 |
| `POST /api/mobile/track-points` | 4.437 | 0 | 147,6 | 19 | 39 | 53 | 316 |
| `POST /api/mobile/check-ins` | 1.210 | 0 | 40,2 | 21 | 42 | 59 | 94 |
| `GET /api/mobile/dealers` | 1.209 | 0 | 40,2 | 22 | 39 | 48 | 316 |
| `GET /api/mobile/check-ins` | 804 | 0 | 26,7 | 16 | 34 | 42 | 92 |
| `GET /api/mobile/routes` | 402 | 0 | 13,4 | 22 | 49 | 78 | 225 |
| **Tổng** | **8.082** | **0** | **268,2** | | | | |

Kết quả xác minh sau lượt thử tải:
- **0% lỗi** ở mức tải 268,2 req/s (cao hơn khoảng 50 lần tải bình quân 5 req/s của 300 NVKD).
- Chống trùng `clientId` hoạt động đúng: 1.210 lượt gọi `POST /api/mobile/check-ins` (gồm ~20% gửi lại cùng `clientId`) ghi đúng 972 dòng duy nhất.
- `EXPLAIN (ANALYZE, BUFFERS)` xác nhận `track_points` cắt bỏ bảng tháng không liên quan (`Subplans Removed: 2`) và đọc bằng `Bitmap Index Scan` trong **0,21 ms**.
- `purgeExpiredTrackingData()` xoá đúng bảng tháng cũ `track_points_2025_01`, phiên ghi quá 45 ngày và check-in quá 18 tháng.

### 3.3. Thử tải lại sau khi nâng máy lên 8 vCPU, 16 GB (02/12/2026 trên CDSV2)
Cùng lệnh và mức tải như 3.2 (20 luồng, 30 giây, lô 20 điểm), trên bản đang chạy `f12548f` (đã có chỉ mục D5). CSDL tạm `seedgw_loadtest` khôi phục từ bản sao lưu CSDL thật sáng 02/12 (15.806 đại lý), thêm 20 tài khoản `LOAD001` đến `LOAD020` giống KD001. Tiến trình web thử chạy riêng cổng 3099, Redis db 1, không đụng dữ liệu thật; đo xong đã xoá CSDL tạm và Redis db 1.

| Lượt | Thành công | Lỗi | Tốc độ (req/s) | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 6.639 | 0 | 220,1 | 35 đến 42 | 53 đến 67 | 63 đến 77 |
| 2 | 6.826 | 0 | 226,5 | 35 đến 41 | 47 đến 54 | 52 đến 58 |

Nhận xét:
- Vẫn **0 lỗi**, p95 dưới 70 ms, gấp khoảng 45 lần tải bình quân 5 req/s của 300 NVKD.
- Tốc độ không tăng so với lần đo 4 vCPU (268 req/s). Lúc tải đỉnh, tiến trình web dùng khoảng 1,3 lõi trong khi cả máy chỉ bận khoảng 25%: **web chạy một tiến trình Node nên giới hạn ở khoảng 1 lõi, thêm vCPU không làm web nhanh hơn**. Lần đo này chạy trên dữ liệu thật nhiều lịch sử hơn CSDL tạm lần trước, nên con số hai lần không so thẳng được.
- Muốn dùng hết 8 vCPU cho web thì chạy 2 đến 3 tiến trình web sau IIS. Việc này đã hoãn, chỉ làm khi thấy chậm lúc cao điểm hoặc trước đợt đưa vào dùng toàn công ty.

## 4. Cấu hình máy chủ CDSV2

Đã áp ngày 02/12/2026, sau khi IT nâng CDSV2 lên **8 vCPU, 16 GB RAM**; `deploy/windows-test/cai-dat-may.ps1` cũng đã đổi theo để lần cài lại không quay về mức 8 GB:
- PostgreSQL (`C:\SeedGW\data\postgres\seedgw.conf`): `max_connections = 100`, `shared_buffers = 2GB`, `effective_cache_size = 8GB`, `work_mem = 16MB`, `maintenance_work_mem = 512MB`. Bản cũ lưu ở `seedgw.conf.bak-20261202`.
- `DATABASE_URL` trong `seedgw.env` thêm `?connection_limit=20&pool_timeout=15`. Web và worker dùng chung tệp này nên mỗi tiến trình tối đa 20 kết nối, tổng 40, còn dư so với `max_connections = 100`.
- Redis: `maxmemory 512mb`, `maxmemory-policy noeviction` (giữ nguyên).
- CSDL thật lúc áp chỉ khoảng 53 MB nên `shared_buffers` 2 GB chưa có tác dụng rõ; sẽ có ích khi dữ liệu vượt khoảng 1 GB.
- Chạy lại `scripts/load-test-mobile.mjs` trên CSDL tạm mỗi khi thêm truy vấn nặng mới vào API app.
