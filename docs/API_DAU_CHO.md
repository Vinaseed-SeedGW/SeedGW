# Đầu chờ API v1: Kết nối Hub Công ty và FAST

Cập nhật: 30/11/2026. SeedGW cung cấp sẵn các đầu chờ HTTP JSON dưới tiền tố `/api/v1/` để:
1. **Hub trung tâm của Công ty** nhập API của SeedGW và hiển thị ứng dụng, số việc chờ, thẻ KPI check-in trực tiếp lên Hub tổng.
2. **FAST Business Online** kiểm tra trạng thái hoặc đẩy sự kiện cập nhật khách hàng/đại lý sang SeedGW trong tương lai.

## 1. Bật khoá truy cập trên máy chủ

Mặc định các đầu chờ bị khoá (trả `HTTP 503`) cho tới khi quản trị thêm khoá ngẫu nhiên ít nhất 32 ký tự vào `C:\SeedGW\config\seedgw.env` (hoặc `.env` trên máy dev) rồi khởi động lại dịch vụ `seedgw-web`:

```env
COMPANY_HUB_API_KEY="<chuỗi ngẫu nhiên ít nhất 32 ký tự>"
FAST_WEBHOOK_SECRET="<chuỗi ngẫu nhiên ít nhất 32 ký tự>"
```

Cách truyền khoá khi gọi API:
- Header `Authorization: Bearer <khoá>` (khuyến nghị), hoặc
- `X-Api-Key: <COMPANY_HUB_API_KEY>` (cho nhóm `/api/v1/hub/*`),
- `X-Fast-Secret: <FAST_WEBHOOK_SECRET>` (cho nhóm `/api/v1/fast/*`).

Mọi lỗi đều trả JSON chuẩn `{ "code": "...", "message": "...", "details"?: ... }`, không lộ stack trace.

## 2. Nhóm API cho Hub Công ty (`/api/v1/hub/*`)

### `GET /api/v1/hub/manifest`
Trả về thông tin định danh của SeedGW để Hub tổng tự gắn ứng dụng (tên, mô tả, phiên bản, đường dẫn các màn hình chính, trạng thái cờ tính năng và danh sách endpoint).

### `GET /api/v1/hub/summary`
- Không truyền tham số: trả về tổng hợp toàn hệ thống (số lượt check-in hôm nay, số NVKD đã check-in / tổng NVKD, tổng việc đang chờ xử lý).
- Có `?employeeCode=KD001`: tự áp đúng phạm vi dữ liệu (`OWN`, `TEAM`, `ORG_UNIT`, `ORG_UNIT_TREE`, `ALL`) và quyền của nhân viên đó, trả về số việc chờ của chính họ (phiếu cần duyệt, đề xuất đại lý, duyệt toạ độ, hỗ trợ), số thông báo chưa đọc và số lượt check-in hôm nay.

### `GET /api/v1/hub/dashboard`
Tham số tuỳ chọn:
- `from=YYYY-MM-DD`, `to=YYYY-MM-DD` (mặc định là tháng hiện tại theo giờ Việt Nam)
- `employeeCode=KD001` (lấy đúng phạm vi của nhân viên đó)
- `orgUnitCode=MA_DON_VI` (lọc theo đơn vị và đơn vị con)

Trả về các chỉ số check-in gọn cho widget Hub tổng: `visits`, `validVisits`, `flaggedVisits`, `validRatePercent`, `withNoteVisits`, `coverage` (`covered`, `active`, `ratePercent`), `staffCheckedInToday`, `staffTotal`, `km`, `newDealers`, `newCustomers`.

## 3. Nhóm API cho FAST (`/api/v1/fast/*`)

### `GET /api/v1/fast/status`
Chấp nhận `FAST_WEBHOOK_SECRET` hoặc `COMPANY_HUB_API_KEY`. Trả về trạng thái kết nối FAST (`configured`, `webhookReady`, số khách hàng FAST đã đồng bộ, số đại lý đã có mã FAST, kết quả lần đồng bộ gần nhất).

### `POST /api/v1/fast/webhook`
Xác thực bằng `FAST_WEBHOOK_SECRET`. Nhận JSON:

```json
{
  "event": "PING | SYNC_REQUEST | CUSTOMER_UPSERT | CUSTOMER_INACTIVE",
  "eventId": "ma-su-kien-chong-trung-tuy-chon",
  "occurredAt": "2026-11-30T08:00:00.000Z",
  "fastCode": "MA_KH_FAST",
  "note": "Ghi chu tuy chon"
}
```

- `PING`: trả `200 OK` ngay để kiểm tra kết nối.
- `SYNC_REQUEST`, `CUSTOMER_UPSERT`, `CUSTOMER_INACTIVE`: chống trùng theo `eventId`, ghi nhật ký vào bảng `integration_logs` và tự đẩy việc đồng bộ vào hàng đợi `fast-sync` (trả `202 Accepted`).
