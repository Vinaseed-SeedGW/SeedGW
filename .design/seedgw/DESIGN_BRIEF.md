# Design Brief: SeedGW

> **Quyết định 34 (19/11/2026):** tên sản phẩm hiện cho người dùng là **SeedGW**. Chữ DMS bỏ ở mọi nơi, kể cả mã gói, package và hạ tầng; phần mềm cũ gọi là "hệ thống cũ".

Ngày: 2026-11-06 · Cập nhật v3: 2026-11-09 · Cập nhật phạm vi: 2026-11-13
Trạng thái: v3 — đã chốt các quyết định ở §9, đã bổ sung Dashboard và kiến trúc thông tin. Chờ duyệt chiến lược mã khách hàng (§10) và trả lời §11.
Tài liệu đi kèm: [INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md) (cấu trúc trang, điều hướng, tên gọi, định nghĩa chỉ số) · [TASKS.md](TASKS.md) (danh sách việc).

> **Phạm vi đợt này (quyết định 27, 13/11/2026):** không làm đơn hàng. Các phần nói về tạo đơn, duyệt đơn, đồng bộ đơn sang FAST, tồn kho, bảng giá, sản phẩm, quy trình duyệt và số liệu Đặt hàng trong tài liệu này để tham khảo cho đợt sau, không làm trong đợt này. FAST chỉ dùng để đọc công nợ đại lý và doanh số Thực bán, riêng danh mục đại lý đồng bộ 2 chiều.
>
> **Quyết định 28 (13/11/2026):** bỏ bộ phận CSKH và Zalo OA khỏi đợt này, thay bằng bộ phận **Trao đổi** (tin nhắn nội bộ, báo lỗi hệ thống). Còn 3 vai trò: Quản trị hệ thống, Quản trị đơn vị, Cán bộ nhân viên. Các phần nói về CSKH, Hộp thư, Phiếu, ASM, Sales Admin, Lãnh đạo trong tài liệu này để tham khảo. Dự kiến hoàn thành toàn bộ 19/3/2027, xem TASKS.md v5.
>
> **Quyết định 29, 30 (14/11/2026):** Trao đổi chỉ còn giữa CBNV và quản trị, gộp thành Hỗ trợ; bỏ bộ phận Trao đổi, Hub còn Kinh doanh và Quản trị. CBNV dùng nút nổi Hỗ trợ trên web và màn hình Hỗ trợ trên app; quản trị dùng trang Quản trị › Hỗ trợ.

## 1. Mục tiêu

Xây một phần mềm nội bộ cho Vinaseed gồm web app + app điện thoại, phục vụ:

1. **Kinh doanh (SeedGW)**: tạo & quản lý đơn hàng, khách hàng, đại lý, check-in của CBNV. Đơn hàng phải đưa được sang **FAST** (phần mềm kế toán) qua API do hệ thống này cấp ra.
2. **Chăm sóc khách hàng (CSKH)**: tiếp nhận thông tin/phản hồi của KH và xử lý, kết nối với các kênh chat của Vinaseed (**Zalo OA**, **Mattermost**).
3. **Quản trị**: quản lý tài khoản CBNV, phân quyền, danh mục sản phẩm, đại lý, kho, bảng giá…

Trước khi vào app, người dùng luôn đi qua một **Hub** chia thành 3 bộ phận trên. Mỗi người chỉ thấy bộ phận mình được cấp quyền.

**Dashboard chỉ số và chỉ tiêu**: theo dõi số lượng hàng bán được, đại lý đặt mua, doanh thu, % hoàn thành chỉ tiêu… Có Dashboard riêng trong Kinh doanh và CSKH, và trang Tổng quan điều hành cho lãnh đạo (mở từ Hub, không phải bộ phận thứ 4). Chi tiết ở IA §3.

> Giả định: "3 bộ phận" = Kinh doanh · CSKH · Quản trị (gộp "quản lý tài khoản" và "quản lý danh mục" vào Quản trị). Nếu khác, chỉ cần đổi cấu hình Hub — kiến trúc không đổi.

## 2. Người dùng & vai trò

| Vai trò | Bộ phận | Việc chính |
|---|---|---|
| NV kinh doanh (thị trường) | Kinh doanh | Check-in tại đại lý, khách hàng hoặc điểm khác (mobile), tạo đơn, chăm sóc đại lý/KH theo tuyến |
| Quản lý vùng / ASM | Kinh doanh | Duyệt đơn, xem check-in & bản đồ NV, báo cáo vùng |
| Admin bán hàng / Sales Admin | Kinh doanh | Kiểm tra đơn, theo dõi đồng bộ FAST, xử lý lỗi đồng bộ |
| NV CSKH | CSKH | Trả lời tin nhắn Zalo, tạo/xử lý phiếu tiếp nhận |
| Trưởng nhóm CSKH | CSKH | Phân công, theo dõi SLA, báo cáo |
| Quản trị hệ thống | Toàn bộ | Mọi chức năng, gồm phân quyền, tạo vai trò, danh mục, API key FAST, tham số hệ thống |
| Quản trị đơn vị (người phụ trách App tại đơn vị) | Quản trị | Trong đơn vị của mình và cấp dưới: tạo tài khoản, sửa thông tin cá nhân, chức danh, đơn vị, quản lý trực tiếp, Trưởng đơn vị |
| Lãnh đạo | Tổng quan điều hành + Dashboard Kinh doanh, CSKH (chỉ xem) | Theo dõi chỉ số, chỉ tiêu, điểm cần chú ý |
| Hệ thống FAST | (máy) | Gọi API lấy đơn hàng, báo lại số chứng từ |

## 3. Kiến trúc thông tin

Toàn bộ sơ đồ trang, điều hướng, thứ tự nội dung, luồng người dùng, tên gọi và URL nằm ở **[INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md)**. Tóm tắt:

- Đăng nhập → **Hub** → một trong 3 bộ phận → menu trái tối đa 2 cấp → chi tiết dùng tab.
- **Kinh doanh** (11 trang): Dashboard, Cần duyệt · Đơn hàng, Tồn kho, Chỉ tiêu · Đại lý, Khách hàng · Tuyến viếng thăm, Check-in · Đồng bộ FAST, Báo cáo.
- **CSKH** (5 trang): Hộp thư, Phiếu tiếp nhận, Khách hàng, Mẫu trả lời, Dashboard.
- **Quản trị** (12 trang): Tài khoản, Vai trò và quyền, Cơ cấu tổ chức · Sản phẩm, Kho, Đại lý, Bảng giá · Quy trình duyệt, Lịch vụ, Tham số · Kết nối, Nhật ký.
- **App điện thoại** (5 tab): Hôm nay, Tuyến, Đơn hàng, Công, Tôi.

## 4. Công nghệ (Combo 4 — Web app sản phẩm React / Next.js)

| Lớp | Lựa chọn | Lý do |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | Chia sẻ type/schema giữa web, mobile, worker |
| Web | Next.js 15 (App Router) + React 19 + TypeScript | Server Components cho màn danh sách nặng dữ liệu, Server Actions cho form |
| UI | Tailwind CSS + shadcn/ui (Radix) | Tự sở hữu component, dễ dựng compound components |
| Bảng dữ liệu | TanStack Table (server-side paging/filter) | Danh sách đơn/đại lý lớn |
| Form | React Hook Form + Zod | Dùng chung schema Zod với API |
| Data fetching client | TanStack Query (inbox, realtime) | Dedup, cache, refetch |
| Biểu đồ | Recharts, tải bằng `next/dynamic` | Dashboard; không làm nặng các trang khác |
| DB | PostgreSQL 16 + Prisma | Quan hệ phức tạp, PostGIS tuỳ chọn cho geofence |
| Auth | Auth.js (Credentials + tuỳ chọn SSO/LDAP nội bộ), JWT cho mobile | Một tài khoản dùng cả web và mobile |
| Hàng đợi / job | BullMQ + Redis (app `worker` riêng) | Đồng bộ FAST, gửi Zalo, refresh token, thông báo Mattermost |
| Realtime | Server-Sent Events (inbox CSKH) | Đơn giản hơn WebSocket, đủ cho 1 chiều server→client |
| File | MinIO (S3-compatible) hoặc S3 | Ảnh check-in, file đính kèm chat |
| Mobile | Expo (React Native) + expo-location, expo-camera, expo-sqlite | Chung TypeScript & schema với web |
| API docs | OpenAPI 3 sinh từ Zod (zod-to-openapi) + trang Scalar/Swagger | Bàn giao cho đội FAST |
| Hạ tầng | Docker Compose trên **server nội bộ**, Nginx ở DMZ + domain công khai, HTTPS (Let's Encrypt/chứng chỉ công ty) | Webhook Zalo, FBO (cloud) và app mobile đều đi qua domain công khai. Cấu hình gợi ý cho 300–400 user: 8 vCPU, 16–32 GB RAM, SSD 1 TB (ảnh check-in), sao lưu ra máy/ổ khác. |
| Giám sát | Sentry + log JSON (pino) + uptime check | |

### Nguyên tắc code bắt buộc (từ vercel-react-best-practices & composition-patterns)

- **Không waterfall**: fetch song song bằng `Promise.all`, bọc phần chậm bằng `<Suspense>` để stream (`async-parallel`, `async-suspense-boundaries`).
- **Server Action phải tự kiểm quyền** như API route (`server-auth-actions`) — không tin vào việc ẩn nút trên UI.
- Chỉ truyền dữ liệu cần thiết xuống Client Component (`server-serialization`); `React.cache()` cho lấy user/quyền trong 1 request.
- Import trực tiếp, **không barrel file** (`bundle-barrel-imports`); bản đồ, biểu đồ, trình soạn thảo dùng `next/dynamic` (`bundle-dynamic-imports`).
- Việc không chặn phản hồi (ghi audit log, đẩy job) dùng `after()` (`server-after-nonblocking`).
- Ô tìm kiếm dùng `useDeferredValue`/`startTransition`; danh sách dài dùng `content-visibility` hoặc ảo hoá.
- Component dùng chung viết theo **compound components** (`<AppShell.Sidebar>`, `<DataTable.Toolbar>`, `<OrderForm.Lines>`), **không thêm boolean prop** để rẽ nhánh — tạo variant rõ ràng (`OrderFormCreate`, `OrderFormEdit`).
- State nằm trong Provider với interface `{ state, actions, meta }`; UI không biết state lưu ở đâu.
- React 19: không `forwardRef`, dùng `use()` thay `useContext()`.

## 5. Mô hình dữ liệu (thực thể chính)

- **Tổ chức & người**: `User`, `Role`, `Permission`, `UserRole`, `OrgUnit` (Công ty → Miền → Vùng → Khu vực), `Employee` (mã NV, chức danh, đơn vị, quản lý trực tiếp).
- **Danh mục** (mã theo FAST): `ProductCategory`, `Product` (**mã FAST = mã chính**, chỉ đọc; thuộc tính bổ sung của SeedGW: ảnh, mô tả kỹ thuật, nhóm hiển thị, quy cách bán), `Unit`, `UnitConversion`, `Warehouse` (mã FAST), `InventorySnapshot` (tồn theo kho × sản phẩm, thời điểm đồng bộ), `PriceList`, `PriceListItem`, `DiscountPolicy`.
- **Khách hàng**: `Dealer` (id UUID + **mã nghiệp vụ = mã FAST**, `legacyCode` mã hệ thống cũ, trạng thái đồng bộ FAST, cấp 1/cấp 2, MST, địa chỉ hành chính, toạ độ, NV phụ trách, hạn mức & công nợ từ FAST), `CodeSequence` (dải mã SeedGW được cấp), `Customer` (nông dân/HTX/hộ — chỉ mã SeedGW, SĐT, Zalo ID, diện tích, cây trồng), `Contact`.
- **Bán hàng**: `Route`, `VisitPlan`, `CheckIn` (chi tiết ở mục Check-in bên dưới), `Order` (cờ cảnh báo: vượt công nợ, thiếu tồn; phiên bản quy trình duyệt), `OrderLine`, `OrderStatusHistory`.
- **Quy trình duyệt**: `ApprovalWorkflow` (theo `OrgUnit`, có phiên bản, kế thừa từ đơn vị cha), `ApprovalStep` (thứ tự, người duyệt theo vai trò/chức danh/người cụ thể, điều kiện kích hoạt, SLA), `ApprovalInstance`, `ApprovalAction`, `Delegation` (uỷ quyền khi vắng).
- **Check-in**: `CheckIn` (nhân viên, đơn vị lúc check-in, loại điểm Đại lý / Khách hàng / Điểm khác, đại lý hoặc khách hàng hoặc tên điểm khác, toạ độ, sai số, giờ trên máy, giờ máy chủ nhận, địa chỉ, ghi chú, ảnh bắt buộc, `roadDistanceKm`, `gpsDistanceKm`, cờ nghi vấn, `clientId` chống trùng), `TrackPoint` (vết GPS 5 giây, chia bảng theo tháng), `TrackSession` (một ngày đi thị trường). SeedGW không quản lý ca và không tính công (§9 mục 19, 20, 21).
- **Tích hợp**: `ApiClient` (FAST, key hash, IP whitelist), `SyncOutbox` (sự kiện chờ đồng bộ, có thứ tự phụ thuộc: KH trước đơn), `SyncLog`, `IntegrationAccount` (Zalo OA token, Mattermost bot), `ZaloQuota` (hạn mức tin ngoài khung đã dùng/còn lại).
- **CSKH**: `Channel`, `Conversation`, `Message`, `Attachment`, `Ticket` (loại, mức ưu tiên, SLA, người xử lý, liên kết KH/đại lý/đơn), `TicketEvent`, `CannedReply`.
- **Số liệu và chỉ tiêu**: `FastSalesLine` (dòng hoá đơn bán và hàng trả lại từ FAST), `SalesDailyFact` (tổng hợp theo ngày × đại lý × sản phẩm × nhân viên × đơn vị tại thời điểm bán × nguồn Đặt hàng/Thực bán; sản lượng kg, doanh thu), `SalesTarget` (kỳ, đơn vị hoặc nhân viên, nhóm sản phẩm, sản lượng, doanh thu), `Season` (lịch vụ).
- **Hệ thống**: `AuditLog`, `Notification`, `SystemSetting`.

## 6. Kiến trúc tích hợp

**FAST Business Online** (hai chiều; FBO là cloud nên đi qua domain công khai):
- Luồng **FAST → SeedGW** (FAST làm gốc): sản phẩm, kho, tồn kho, KH/đại lý, công nợ & hạn mức, **hoá đơn bán và hàng trả lại** (cho chỉ số Thực bán). Đồng bộ định kỳ (danh mục: mỗi giờ + nút "Đồng bộ ngay"; tồn kho & công nợ: 15 phút; hoá đơn: 15–60 phút tuỳ giới hạn API) và tra cứu trực tiếp khi tạo đơn nếu FBO có API. Nếu FBO không cho lấy hoá đơn qua API: tạm nhập file Excel xuất từ FAST.
- Luồng **SeedGW → FAST**: KH mới tạo trên SeedGW (theo §10), đơn hàng đã duyệt. Hàng đợi có thứ tự: KH phải được FAST xác nhận trước khi đơn của KH đó được gửi.
- Khi đơn được duyệt → ghi `SyncOutbox` (transactional outbox, cùng transaction với đổi trạng thái).
- Chế độ **Pull** (khuyến nghị nếu FAST hỗ trợ): FAST gọi `GET /api/v1/orders?status=approved&since=…` → xử lý → `POST /api/v1/orders/{id}/ack` trả số chứng từ FAST / lỗi.
- Chế độ **Push** (nếu FAST có API nhận): worker gọi API FAST, retry luỹ tiến, idempotency key = mã đơn.
- API danh mục cho FAST đối chiếu: `/api/v1/products`, `/dealers`, `/customers` (đọc), và nhận ngược công nợ/tồn kho nếu cần (`PUT /api/v1/dealers/{code}/debt`).
- Bảo mật: API key riêng mỗi client, chữ ký HMAC-SHA256 + timestamp chống replay, IP whitelist, rate limit, log toàn bộ request.

**Zalo OA**: webhook `POST /api/webhooks/zalo` (xác thực chữ ký) → lưu `Message` → gán `Conversation`/`Ticket` → đẩy SSE tới inbox. Trả lời qua Zalo OA Open API bằng worker. Worker tự refresh access token trước khi hết hạn. Tuân thủ giới hạn khung thời gian/loại tin mà Zalo OA cho phép gửi.

**Mattermost**: bot account + REST API v4 để đăng thông báo (phiếu mới, phiếu quá SLA, lỗi đồng bộ FAST) vào kênh; outgoing webhook/slash command `/phieu` để tra cứu/nhận phiếu từ Mattermost.

**Mobile**: `POST /api/mobile/check-ins` (idempotent theo `clientId` UUID sinh trên máy) — app lưu SQLite trước, đồng bộ sau → **không mất check-in khi mất mạng**.

## 7. Yêu cầu phi chức năng

- Check-in: luôn được ghi nhận (offline-first), thời gian chuẩn lấy từ server khi đồng bộ, lưu cả giờ thiết bị để phát hiện chỉnh giờ.
- Bảo mật: HTTPS, mật khẩu bcrypt/argon2, khoá tài khoản sau N lần sai, phân quyền theo vai trò **và** phạm vi dữ liệu (NV chỉ thấy đại lý/đơn của tuyến mình, ASM thấy cả vùng).
- Audit log cho mọi thao tác tạo/sửa/xoá/duyệt.
- Hiệu năng: danh sách 10.000+ đại lý phân trang server < 1s; trang đầu LCP < 2.5s trên mạng 4G.
- Giao diện tiếng Việt, ngày dd/MM/yyyy, tiền VND, responsive (web dùng được trên tablet).
- Sao lưu DB hằng ngày, giữ 30 ngày.
- Dashboard đọc từ bảng tổng hợp, không tính trực tiếp từ dữ liệu gốc; mỗi khối số hiện thời điểm cập nhật; phạm vi dữ liệu áp ở phía máy chủ, kể cả khi xuất Excel.

## 8. Định hướng thẩm mỹ

Giao diện nghiệp vụ gọn, mật độ thông tin cao, chủ đạo xanh lá `#005b36` kết hợp trắng; toàn bộ chữ dùng UTM Neo Sans Intel; logo dùng đúng file vector và quy chuẩn Brand Guideline. Tạm thời chưa làm giao diện tối và chưa dùng màu riêng cho từng bộ phận; người dùng biết đang ở đâu nhờ tên bộ phận và đường dẫn trang. Chi tiết tại [BRAND.md](BRAND.md).

## 9. Quyết định đã chốt (2026-11-06)

| # | Chủ đề | Quyết định | Hệ quả thiết kế |
|---|---|---|---|
| 1 | FAST | **FAST Business Online (FBO)** — bản cloud | FBO nằm ngoài mạng nội bộ → mọi trao đổi đi qua domain công khai. Cần xác nhận với FAST: FBO có API nhận chứng từ/danh mục không, chi phí mở API, hay FBO gọi vào API của SeedGW. Thiết kế giữ cả 2 chế độ Push/Pull (xem §6). |
| 2a | Mã khách hàng | FAST làm gốc; KH tạo mới trên SeedGW phải đẩy sang FAST | Xem **§10 Chiến lược mã khách hàng** (đề xuất, chờ duyệt). |
| 2b | Mã vật tư | **FAST chuẩn 100%** | SeedGW **không tạo** sản phẩm; chỉ đồng bộ từ FAST, bổ sung thuộc tính riêng của SeedGW (ảnh, mô tả kỹ thuật, nhóm hiển thị, quy cách bán). |
| 2c | Mã kho | **FAST chuẩn** | Đồng bộ kho từ FAST; tồn kho lấy từ FAST để cảnh báo khi tạo đơn. |
| 3 | Zalo OA | Đã có OA, **gói Nâng cao** (99.000đ/tháng: tương tác cơ bản & nâng cao, 2.000 tin tư vấn ngoài khung, KH nhận 4 tin truyền thông/tháng, 5 tổng đài viên, 15 lượt xuất bản nội dung). Admin: **Khối Marketing & PTSP** | Admin OA (Marketing & PTSP) phải tạo app trên Zalo for Developers và cấp quyền cho SeedGW. Dự kiến trả lời **trong khung tương tác** không tốn hạn mức, **ngoài khung** trừ vào 2.000 tin (xác minh quy định ở task R2) → hộp thư phải hiện thời hạn khung và bộ đếm hạn mức. Gửi tin CSAT chỉ khi còn trong khung. Giới hạn 5 tổng đài viên áp cho giao diện OA Manager — cần xác nhận không áp cho tin gửi qua API. |
| 4 | Mattermost | **Tự host** | SeedGW gọi trực tiếp trong mạng nội bộ; cần admin Mattermost bật Bot Accounts + Integrations (slash command, outgoing webhook). |
| 5 | Hạ tầng | **Server nội bộ, có domain công khai** | Nginx reverse proxy ở vùng DMZ; chỉ mở ra Internet: web đăng nhập, `/api/mobile/*`, `/api/v1/*` (giới hạn IP của FBO nếu có), `/api/webhooks/zalo`. Xem task F7. |
| 6 | Người dùng | **300–400**, cần **Android và iOS** | Cần tài khoản Apple Developer đứng tên pháp nhân Vinaseed (cần số D-U-N-S); phát hành iOS dạng Unlisted App hoặc Custom App qua Apple Business Manager. Ảnh check-in ~90–180 GB/năm → lưu trữ & chính sách nén. |
| 7 | Chấm công (đổi ngày 11/11/2026, xem mục 20) | Check-in **thay máy chấm công** cho cán bộ kinh doanh; chưa có HRM | Bổ sung phân hệ **Chấm công**: ca làm việc, lịch nghỉ, giải trình/đơn từ, chốt công tháng, bảng công; chuẩn hoá dữ liệu & API/Excel xuất sang HRM sau này (task T1–T5). |
| 8 | Duyệt đơn | **Mỗi đơn vị một quy trình riêng, tự cấu hình**. Khi tạo đơn: **cảnh báo** tồn kho giống & hạn mức công nợ, **không chặn** | Trình cấu hình quy trình duyệt theo đơn vị (task A10). Đơn mang cờ "vượt công nợ"/"thiếu tồn" để người duyệt thấy; quy trình có thể thêm bước duyệt khi có cờ. |
| 9 | Điều hướng (2026-11-09) | **Luôn qua Hub**; menu tối đa 2 cấp | Ngoại lệ duy nhất: link từ thông báo tới thẳng đối tượng. Xem IA §0, §2. |
| 10 | Vị trí Dashboard (2026-11-09) | **Tổng quan điều hành mở từ Hub + Dashboard trong từng bộ phận** | Hub vẫn là 3 bộ phận. Phạm vi số liệu theo vai trò. Xem IA §3. |
| 11 | Số lượng hàng bán (2026-11-09) | **Hai chỉ số tách rõ: Đặt hàng (SeedGW) và Thực bán (FAST)** | Cần lấy thêm hoá đơn và hàng trả lại từ FBO (task R1, K2). |
| 12 | Chỉ tiêu kế hoạch (2026-11-09) | **Có giao chỉ tiêu**, nhập tay hoặc Excel | Thêm trang Chỉ tiêu và Lịch vụ (task K3). |
| 13 | Nhận diện (2026-11-09) | **Logo có câu "A MEMBER OF THE PAN GROUP", theo quy chuẩn Brand Guideline trang 11-13; toàn bộ chữ UTM Neo Sans Intel, đã được phép nhúng; gạch chân chỉ khi di chuột; chủ đạo `#005b36` và trắng** | Xem [BRAND.md](BRAND.md). Bỏ màu riêng từng bộ phận và giao diện tối trong giai đoạn này (task F2). |
| 14 | Cỡ logo và chân trang (2026-11-09) | **4 cỡ logo S, M, L, XL theo vị trí; cuối trang có bản quyền và liên hệ Phòng ĐMST&CĐS** | Xem [BRAND.md](BRAND.md) §1, §5 (task F2, M1). |
| 15 | Công cụ xây dựng (2026-11-09) | **Claude xây dựng toàn bộ Backend, Frontend và app** | Các lớp và định dạng code ở [AGENTS.md](../../AGENTS.md); cách khởi tạo ở [docs/KHOI_TAO.md](../../docs/KHOI_TAO.md). |
| 16 | Hai cấp quản trị (2026-11-10) | **Quản trị hệ thống toàn quyền; Quản trị đơn vị chỉ quản lý tài khoản và Trưởng đơn vị trong phạm vi của mình** | Chỉ Quản trị hệ thống sửa ma trận quyền, tạo và xoá vai trò, đăng nhập thay. Không ai sửa vai trò mình đang giữ. Quản trị đơn vị không gán được vai trò có phạm vi rộng hơn mình. |
| 17 | Một người duyệt hai bước liên tiếp (2026-11-11) | **Bước sau tự qua, chỉ khi hai bước nằm liền nhau trong chuỗi của đơn** | Bước không chạy hoặc tự duyệt theo ngưỡng thì bỏ qua khi xét liền nhau. Có người khác duyệt xen giữa thì phải duyệt lại. Chỉ người đã thực sự duyệt bước trước mới được tính, kể cả khi nhận uỷ quyền. Hệ thống ghi một lượt duyệt chuyển tiếp riêng để kiểm toán phân biệt với lượt duyệt thật (task A10, S4). |
| 18 | Trình cấu hình quy trình (2026-11-11) | **Dựng chuỗi bước bằng kéo thả** | Kéo khối loại người duyệt vào chuỗi để chèn bước, kéo tay nắm để đổi thứ tự. Vẫn có nút lên, xuống và phím mũi tên cho người không kéo được. Không thêm thư viện. |
| 19 | Ca làm việc (2026-11-11) | **Bỏ ca làm việc, gán ca và lịch nghỉ khỏi SeedGW** | CBKD đi nhiều địa điểm, giờ làm khác nhau. Nhân viên dùng dữ liệu check-in để tính công với kế toán đơn vị. Phân hệ Chấm công (T1 đến T5) cần xác định lại phạm vi. |
| 20 | Check-in và chấm công (2026-11-11) | **SeedGW chỉ ghi lại check-in và xuất báo cáo ghé thăm, không tính công** | Mỗi check-in ghi: điểm (đại lý, khách hàng hoặc điểm khác), thời gian, nội dung làm việc (không bắt buộc), km từ điểm check-in trước trong ngày. Nhân viên xem của mình, quản lý xem nhân viên mình quản lý, xuất Excel cho kế toán đơn vị tính công. Bỏ Vào ca, Ra ca, bảng công, đơn từ, chốt kỳ công, tích hợp HRM (task T1 đến T5). |
| 21 | Ảnh và km khi check-in (2026-11-11) | **Ảnh bắt buộc, chụp bằng máy ảnh trong app có in giờ và vị trí; km theo đường đi thực tế từ vết GPS 5 giây; check-in chỉ trên app, web chỉ có báo cáo** | App ghi vị trí và gửi theo lô, máy chủ khớp vết vào đường bằng máy chủ tìm đường tự dựng, địa chỉ lấy từ nhà cung cấp Việt Nam. Excel theo mẫu cự ly di chuyển, thêm cột Tên đại lý và Ghi chú. Chi tiết ở [CHECK_IN_PLAN.md](CHECK_IN_PLAN.md). |
| 22 | Thời gian lưu dữ liệu check-in (2026-11-12) | **Dòng check-in giữ 18 tháng, ảnh giữ 45 ngày** | Điểm GPS thô giữ 45 ngày cùng ảnh, km đã tính giữ theo dòng check-in. Job worker xoá dữ liệu quá hạn mỗi đêm. Chi tiết ở [CHECK_IN_PLAN.md](CHECK_IN_PLAN.md) §7. |
| 23 | Thư viện cho app check-in (2026-11-12) | **Duyệt `expo-camera`, `expo-location`, `expo-task-manager`, `expo-image-manipulator`, `react-native-view-shot`** | Người dùng giao làm R3 sau khi xem danh sách. Đều miễn phí, bản đúng với Expo SDK của dự án. Ghi vị trí chạy nền cần bản build riêng của app, không chạy được trong Expo Go. |
| 27 | Bỏ phần đơn hàng khỏi đợt này (2026-11-13) | **Không làm tạo đơn, duyệt đơn, đồng bộ đơn sang FAST, tồn kho, bảng giá, sản phẩm. Xoá hẳn Quy trình duyệt (A10). FAST chỉ đọc công nợ và Thực bán. Dashboard tính từ check-in, đại lý và Thực bán** | Đã xoá code, 4 bảng quy trình duyệt và uỷ quyền (đang 0 dòng) và 11 quyền liên quan. Kế hoạch mới 55 buổi làm việc, từ 16/11/2026 tới 26/3/2027 (TASKS.md v4). Làm lại phần đơn hàng khi có quyết định mới. |
| 28 | Ba vai trò, bỏ CSKH, thêm Trao đổi (2026-11-13) | **Vai trò: Quản trị hệ thống (toàn công ty), Quản trị đơn vị (đơn vị và đơn vị con), Cán bộ nhân viên (của mình). Chức danh là trường thông tin trên tài khoản. Bỏ CSKH và Zalo OA; Hub còn Kinh doanh, Trao đổi, Quản trị. Trao đổi gồm Tin nhắn nội bộ và Báo lỗi gửi Quản trị đơn vị, chuyển tiếp lên Quản trị hệ thống. Danh mục đại lý đồng bộ 2 chiều với FAST, có nút Đồng bộ FAST. "Lâu chưa ghé thăm" theo cấp đại lý: cấp 1 sau 14 ngày, cấp 2 sau 30, cấp 3 sau 45, sửa được ở Tham số** | Ngày tính từ lần check-in gần nhất của bất kỳ ai tại đại lý; chưa từng ghé thì tính từ ngày vào danh mục; bỏ qua đại lý ngừng hoạt động. Migration đã gộp vai trò cũ: asm sang Quản trị đơn vị, các vai trò khác sang Cán bộ nhân viên. Duyệt thêm thư viện expo-updates và leaflet. Giai đoạn xây dựng chạy trên máy cá nhân, thử với 2 đến 3 tài khoản, điện thoại nối qua Cloudflare Tunnel; khi xong chuyển sang máy chủ của IT. |
| 29 | Trao đổi chỉ giữa CBNV và quản trị (2026-11-14) | **Bỏ nhắn tin giữa nhân viên với nhau. Gộp Tin nhắn và Báo lỗi thành một mục Hỗ trợ: mỗi lần gửi là một yêu cầu có loại Hỏi đáp, Báo lỗi, Góp ý, có trạng thái. Gửi Quản trị đơn vị trước, Quản trị đơn vị chuyển lên Quản trị hệ thống khi cần. Hộp chung của đơn vị, ai nhận xử lý thì ghi tên. Lưu 18 tháng** | Quyền đổi thành `support.request.create` và `support.request.manage`, migration đổi mã tại chỗ nên vai trò giữ nguyên quyền đã gán. Giai đoạn 3 còn 7 buổi, 2 buổi dư để dự phòng, giữ mốc 19/3/2027. |
| 30 | Hỗ trợ chia theo vai trò, bỏ bộ phận Trao đổi (2026-11-14) | **Hub còn 2 bộ phận: Kinh doanh, Quản trị. Web: Cán bộ nhân viên có nút nổi Hỗ trợ ở góc dưới bên phải mọi trang; Quản trị đơn vị và Quản trị hệ thống tiếp nhận, xử lý, chuyển lên ở trang Quản trị › Hỗ trợ `/quan-tri/ho-tro`. App: màn hình Hỗ trợ riêng mở từ tab Tôi** | Nút nổi không hiện với người có quyền xử lý, không có ở trang đăng nhập (đã có liên hệ ở chân trang). App không dùng nút nổi vì che camera và bản đồ. Quyền giữ nguyên `support.request.create`, `support.request.manage`; không cần migration. |
| 31 | Năm vai trò, phê duyệt Tuyến và Chỉ tiêu (2026-11-17) | **Vai trò: Quản trị hệ thống (một hoặc nhiều người, toàn công ty), Quản trị đơn vị (hỗ trợ kỹ thuật ở đơn vị), Lãnh đạo đơn vị (Trưởng đơn vị trong Cơ cấu tổ chức: Giám đốc chi nhánh, công ty con), Quản lý (cấp trên trực tiếp của NVKD, mỗi đơn vị tick có hoặc không), NVKD. Tuyến (theo tuần hoặc theo ngày, Quản trị đơn vị chọn cho đơn vị) và Chỉ tiêu tháng do NVKD tự đăng ký, duyệt theo luồng NVKD, Quản lý (nếu đơn vị bật và NVKD có Quản lý trực tiếp), Lãnh đạo đơn vị. Tuyến đã duyệt có nút Chỉ đường mở Google Maps theo đúng thứ tự** | Thay quyết định 28 về vai trò. Không phải Quy trình duyệt cấu hình được đã bỏ ở quyết định 27, chỉ là luồng cố định 2 cấp cho 2 loại phiếu. Quản lý chỉ thấy NVKD có mình là Quản lý trực tiếp. NVKD chưa có Quản lý trực tiếp thì lên thẳng Trưởng đơn vị; mọi đơn vị đều có Trưởng đơn vị. Lãnh đạo đơn vị có thể đăng ký tuyến và chỉ tiêu (không bắt buộc) và tự duyệt, không cần Lãnh đạo đơn vị cha duyệt. Khi đổi Trưởng đơn vị hoặc Quản lý trực tiếp, phiếu đang chờ tự chuyển sang người mới. Hạn nộp tuyến tuần 17:00 thứ Sáu tuần trước, tuyến ngày 17:00 hôm trước, nộp muộn vẫn nhận và gắn nhãn. Chỉ tiêu tháng gồm lượt ghé thăm, số đại lý được ghé, Thực bán (kg, khi nối FAST). Check-in ngoài tuyến không bị chặn. F3b, A10b, K3a và S8 làm xong 17/11, trước demo (S8 kéo lên theo yêu cầu 17/11). S8 duyệt thêm: tuyến tuần chia từng ngày thứ Hai đến thứ Bảy, mặc định Theo tuần; đăng ký tuần này và tuần sau, hoặc hôm nay tới 7 ngày tới; đăng ký trên app và web (web thêm ngày 18/11); đại lý trong phạm vi phụ trách, tối đa 30 điểm mỗi ngày; tỉ lệ hoàn thành tuyến chưa lên Dashboard. A7b (18/11): gộp đại lý trùng không xoá bản gộp (chuyển Ngừng hoạt động, có lịch sử gộp), không gộp hai đại lý cùng có mã FAST (gộp trên FAST trước), Quản trị hệ thống và Quản trị đơn vị (trong phạm vi) được gộp và sửa số, số giả dùng chung thì bỏ số khỏi các đại lý. A9b (18/11): 5 tham số ghi hành trình và km theo GPS ở Tham số, chỉ áp cho lần tính từ lúc đổi, không tính lại các ngày cũ. M5 (18/11): duyệt thêm thư viện expo-device để phát hiện máy root, jailbreak (chỉ gắn cờ, không báo nhân viên); ngưỡng tốc độ giữa hai lượt check-in ở Tham số, mặc định 120 km/h. Ngày 18/11: Quản trị hệ thống truy cập và thay đổi được mọi tính năng, gồm duyệt thay, trả lại thay, rút lại thay, đăng ký và sửa thay tuyến, chỉ tiêu (nhật ký ghi rõ làm thay); Quản lý, Lãnh đạo đơn vị không sửa thay. Duyệt thêm 17/11: chỉ đăng ký hoặc sửa chỉ tiêu tháng này và tháng sau, tháng đã qua chỉ xem; sửa chỉ tiêu đã duyệt tạo bản sửa phải duyệt lại, bản cũ vẫn hiệu lực trong lúc chờ; Quản trị đơn vị chỉ xem phiếu để hỗ trợ, không duyệt; NVKD đăng ký trên web và app, Quản lý và Lãnh đạo đơn vị duyệt trên cả hai. |
| 32 | Nút nổi Hỗ trợ cho mọi người, trên web và app (2026-11-19) | **Mọi tài khoản đều có nút nổi Hỗ trợ ở góc dưới bên phải: web ở mọi trang (Hub và các bộ phận), app ở cả 4 tab ngay trên thanh tab. Người gửi (NVKD, Quản lý, Lãnh đạo đơn vị) gửi tới Quản trị đơn vị; Quản trị đơn vị có thêm lối vào hộp chung và gửi yêu cầu của mình thẳng Quản trị hệ thống; Quản trị hệ thống chỉ có lối vào trang xử lý, không tự gửi cho mình** | Thay phần "nút nổi không hiện với người có quyền xử lý" và "app không dùng nút nổi" của quyết định 30. Web dưới 768 px chỉ còn biểu tượng tròn. App: nút không hiện khi mở máy ảnh check-in và các màn mở chồng; bấm nút thì chụp màn hình đang xem để người dùng chọn đính kèm; các tab chừa khoảng trống cuối để nút không che nút bấm cuối. Số đỏ: trả lời mới của mình cộng việc chờ xử lý. Vẫn giữ mục Hỗ trợ trong tab Tôi. |
| 33 | FAST chỉ đồng bộ danh mục khách hàng, bỏ Mattermost, tạm hold chỉ tiêu, công nợ, doanh thu (2026-11-19) | **Kết nối FAST trước hết để đồng bộ liên tục danh sách đại lý, khách hàng (FAST sang SeedGW 5 phút một lần theo đặc tả bản 1.7). Không kết nối Mattermost. Chỉ tiêu tháng, công nợ, doanh thu Thực bán tạm ẩn khỏi web và app** | Thay phần Mattermost ở §6 và quyết định 4. Cờ bật tắt ở `packages/contracts/src/features.ts`, dữ liệu chỉ tiêu đã có giữ nguyên. Yêu cầu hỗ trợ quá hạn chỉ hiện ở Hub và trang Hỗ trợ, không báo ra kênh ngoài. Chiều SeedGW tạo khách hàng sang FAST (`createCustomer`) làm khi FAST trả lời về dải mã và API cập nhật. |
| 34 | Tên SeedGW, bỏ chữ DMS ở mọi nơi (2026-11-19) | **Tên hiện cho người dùng trên web và app là SeedGW, đặt cạnh logo Vinaseed (logo giữ nguyên). Bỏ chữ DMS ở mọi nơi: mã gói `vn.vinaseed.seedgw`, package `@seedgw/*`, thư mục tài liệu `.design/seedgw`, cơ sở dữ liệu, kho ảnh, Docker, tên miền `seedgw-thu` và `seedgw`. Phần mềm cũ gọi là "hệ thống cũ"** | Mã gói mới là app mới: máy thử gỡ app cũ sau khi đã gửi hết dữ liệu, cài app mới, quản trị duyệt máy một lần. App lên 0.2.0 để bản cập nhật mới không chạy vào app cũ. Lời đồng ý vị trí ra bản 2026-11-19 chỉ đổi tên. Giữ nguyên: chú thích trong migration đã chạy, lịch sử commit, nhật ký thao tác cũ. Hằng số `APP_NAME` ở `@seedgw/config/brand` |
| 35 | Máy chủ chính thức (2026-11-30) | **Chọn máy Windows Server 2022 CDSV2 (10.10.8.44, VMware 4 vCPU, 8 GB RAM) làm máy chủ Production, thay cho máy ảo Ubuntu ở F7. Cài thẳng trên Windows, không Docker: PostgreSQL 16, Redis, MinIO tự build, web và worker chạy dịch vụ Windows, IIS làm cổng HTTPS** | Cách cài ở `deploy/windows-test`. Địa chỉ `https://seedgw.vinaseed.com.vn`; ra Internet cần IT chuyển cổng 80, 443 vào 10.10.8.44 và bản ghi DNS chỉ phân giải (không qua proxy Cloudflare, ảnh check-in không đi qua bên thứ ba), dùng chứng chỉ HTTPS sẵn có của đuôi `vinaseed.com.vn` (tệp `.pfx` nạp bằng `cau-hinh-iis.ps1 -PfxPath`). Máy chủ thử (Test) vẫn là `deploy/staging`. Chưa có máy chủ tìm đường OSRM trên Windows nên km tính theo GPS. Cần IT nâng RAM lên 16 GB, thêm ổ dữ liệu và thư mục sao lưu ngoài máy |
| 36 | Điểm check-in thay Đại lý, Khách hàng (2026-12-07) | **Gộp Đại lý và Khách hàng thành Điểm check-in, không chia theo người hay đơn vị phụ trách để giảm nguy cơ lộ dữ liệu. Mỗi điểm chỉ hiện tên, địa chỉ, toạ độ. Nhân viên chỉ thấy điểm gần mình trên app, danh sách đầy đủ chỉ Quản trị xem. Bỏ Tuyến viếng thăm. Độ phủ là số điểm khác nhau đã ghé, tính từ check-in. Điểm chưa có toạ độ lấy toạ độ ước lượng từ địa chỉ qua Vietmap** | Thay phần đại lý của quyết định 26, 28 (Lâu chưa ghé theo cấp), 31 (Tuyến). Số điện thoại, chủ, mã số thuế, cấp, người và đơn vị phụ trách giữ trong CSDL, không đọc ra giao diện, API app, Excel; bảng tuyến, khách hàng giữ nguyên, xoá hẳn phải hỏi lại. Toạ độ ước lượng (nguồn `GEOCODED`) phần lớn là tâm xã cũ, không gắn cờ Xa điểm; lần check-in đầu vẫn tạo đề xuất toạ độ thật. Job worker 15 phút một lần, mỗi điểm thử một lần; thử 60 điểm được 51. Kế hoạch ở `docs/KE_HOACH_DIEM_CHECK_IN.md` |
| 37 | SeedGW tối giản, chỉ phục vụ check-in (2026-12-09) | **Chỉ còn một vòng: nhân viên check-in trên app; Quản lý theo dõi nhân viên được gán cho mình; Quản trị đơn vị theo dõi, xuất báo cáo, lo tài khoản và báo lỗi của đơn vị; Quản trị hệ thống lo toàn bộ. Bỏ Hub, đăng nhập vào thẳng Check-in. Check-in có tab Tổng hợp với biểu đồ thay Dashboard, Báo cáo. Hỗ trợ rút gọn thành Báo lỗi có mã phiếu, mỗi phiếu gửi email tới địa chỉ đặt ở Tham số** | Thay phần Hub của quyết định 30, 32 và phần vai trò của quyết định 31. Còn 4 vai trò: Nhân viên, Quản lý, Quản trị đơn vị, Quản trị hệ thống; Lãnh đạo đơn vị không gán ai nữa. Một nhân viên có một hoặc nhiều Quản lý (bảng `user_managers`), Quản lý thấy nhiều tầng, gán khác đơn vị được. Ẩn bằng cờ trong `features.ts`, không xoá dữ liệu. Duyệt thư viện `nodemailer`. Kế hoạch ở `docs/KE_HOACH_TOI_GIAN_CHECK_IN.md` |
| 26 | Danh mục đại lý (2026-11-13) | **Mã khách hàng (tự nhập) trên hệ thống cũ là mã FAST; giữ 3 cấp đại lý C1, C2, C3; tỉnh đổi sang 34 tỉnh mới, xã, huyện, tỉnh cũ giữ dạng chữ; nhập đại lý trước, gán nhân viên sau** | Giữ 15 trường quan trọng: mã FAST, mã hệ thống cũ, tên, cấp, đại lý cấp trên, mã số thuế, trạng thái, điện thoại, chủ đại lý và điện thoại chủ, địa chỉ, tỉnh, toạ độ, đơn vị và nhân viên phụ trách. Bỏ các cột gần như trống (email, fax, website, sinh nhật, sở thích, ngành nghề, vốn, doanh thu, điểm tích luỹ, hạng thành viên). Đơn vị phụ trách tạo đúng tên trên hệ thống cũ, mã theo tiền tố mã đại lý, sửa sau ở Cơ cấu tổ chức. |
| 25 | Đăng nhập app và thiết bị (2026-11-13) | **Duyệt `expo-secure-store`. Máy đầu tiên của nhân viên dùng được ngay, máy thứ hai chờ quản trị duyệt; duyệt máy mới thì máy cũ tự bị thu hồi** | Chưa duyệt `expo-crypto`, `expo-local-authentication` và `leaflet`: mã check-in sinh bằng hàm có sẵn, chưa có Face ID, trang Báo cáo ghé thăm chưa có bản đồ. Lưu ảnh MinIO và khoá đăng nhập app tự viết, không thêm thư viện. |
| 24 | Xuất Excel và địa chỉ trên app thử (2026-11-13) | **Duyệt thêm `expo-file-system`, `expo-sharing`. Bản thử R3 gắn tạm khoá Vietmap trong app** | App tự ghi file .xlsx (không thêm thư viện Excel) rồi mở bảng chia sẻ. Khoá Vietmap nằm trong biến EAS `EXPO_PUBLIC_VIETMAP_API_KEY` chỉ cho bản thử, cài trên vài máy; thử xong đổi khoá. Bản chính thức hỏi địa chỉ qua máy chủ (V3). |

## 10. Chiến lược mã khách hàng (đề xuất — chờ duyệt)

### Phạm vi
Mã FAST chỉ áp cho đối tượng **mua hàng và xuất hoá đơn** từ Vinaseed (đại lý cấp 1, đại lý cấp 2 mua trực tiếp, KH tổ chức). Nông dân/HTX chỉ phát sinh ở CSKH hoặc khảo sát thị trường **không cần mã FAST**, chỉ có mã SeedGW.

### So sánh 3 cách

| | A. Giữ 2 mã như hiện tại (mã hệ thống cũ + mã FAST, bảng ánh xạ) | B. FAST sinh mã, SeedGW chờ mã trả về | **C. Một mã duy nhất: SeedGW cấp mã theo dải riêng, đẩy sang FAST làm mã FAST** |
|---|---|---|---|
| Số mã nghiệp vụ | 2 | 1 (sau khi FAST trả về) | 1 ngay từ lúc tạo |
| Tạo KH mới ngoài thị trường | Có mã SeedGW ngay; mã FAST thiếu đến khi kế toán tạo tay | KH ở trạng thái "chờ mã" — phụ thuộc FBO phản hồi | Có mã ngay khi yêu cầu tới máy chủ (mất mạng thì chờ có mạng); khách chỉ tồn tại bên FAST sau khi FBO xác nhận |
| Rủi ro sai lệch | **Cao**: ánh xạ sai/thiếu → đơn đẩy nhầm KH, công nợ lệch, báo cáo 2 bên không khớp | Thấp | Thấp — chỉ cần chống trùng dải mã |
| Phụ thuộc FBO | Thấp | **Cao** (FBO lỗi = không có mã) | Trung bình (đẩy sang FBO có thể chậm, nhưng mã đã có) |
| Yêu cầu với FAST | Không | FBO phải có API tạo KH **và trả mã** | FBO phải cho phép tạo KH **với mã truyền vào** (FAST thường cho nhập mã thủ công — cần xác nhận) |
| Tra cứu, đối soát | Phải nhớ 2 mã | 1 mã | 1 mã |

### Ảnh hưởng tới dữ liệu so với cách hiện tại
1. **Chuyển đổi dữ liệu cũ**: mỗi KH đang có 2 mã → lấy **mã FAST làm mã chính**, mã hệ thống cũ lưu vào trường `legacyCode` (vẫn tìm kiếm được, in trên lịch sử). Không mất dữ liệu.
2. **KH chỉ có trên hệ thống cũ, chưa có trên FAST** → danh sách riêng: kế toán quyết định tạo mới bên FAST (đẩy qua API với mã theo dải SeedGW) hay loại bỏ.
3. **KH có trên FAST nhưng không có trên SeedGW** → nhập vào SeedGW, gán NV phụ trách.
4. **KH trùng** (cùng MST/SĐT, khác mã) → gộp trước khi chuyển đổi; đơn hàng lịch sử trỏ về KH sau gộp.
5. **Đơn hàng lịch sử** tham chiếu mã hệ thống cũ → ánh xạ qua `legacyCode`, báo cáo so sánh cùng kỳ vẫn đúng.
6. **Thói quen người dùng**: NV kinh doanh quen mã hệ thống cũ → ô tìm kiếm nhận cả 2 mã trong 6–12 tháng đầu.

### Khuyến nghị: **Cách C**
- Mỗi KH có 1 **khoá kỹ thuật** (UUID, không hiển thị, không bao giờ đổi) + 1 **mã nghiệp vụ = mã FAST**.
- Thống nhất với kế toán **dải mã riêng** cho KH tạo từ SeedGW, theo đúng định dạng/độ dài mã FAST (vd `DL` + số tăng 5 chữ số). Không gắn mã vùng vào mã, vì đại lý có thể chuyển vùng trong khi mã không đổi. Dải chỉ áp cho khách tạo mới sau go-live.
- Chống trùng: kế toán không dùng tiền tố của SeedGW và số tự tăng của FAST (nếu bật) không chạm dải này. SeedGW vẫn kiểm tra mã trên FBO trước khi gửi; nếu trùng thì báo lỗi để xử lý tay, không ghi đè.
- KH mới tạo trên SeedGW → (tuỳ cấu hình) Sales Admin duyệt thông tin pháp lý (tên, MST, địa chỉ xuất HĐ) → đẩy sang FBO bằng cùng mã. Trạng thái: `Nháp → Chờ duyệt → Đã gửi FAST → Đã xác nhận` / `Lỗi`.
- Đơn của KH mới **tạo và duyệt được ngay**, nhưng hàng đợi đồng bộ đảm bảo **KH sang FAST trước, đơn sang sau**.
- **Phân chia quyền làm gốc theo trường**: FAST làm gốc tên pháp lý, MST, địa chỉ xuất hoá đơn, công nợ, hạn mức; SeedGW làm gốc toạ độ, NV phụ trách, tuyến, ảnh, người liên hệ, phân loại đại lý. Sửa trường thuộc FAST trên SeedGW → gửi yêu cầu cập nhật sang FAST, không ghi đè cục bộ.
- Lý do chọn: chỉ một mã nên hết lỗi ánh xạ, NV thị trường vẫn có mã khi FBO chậm, kế toán không phải tạo tay, đối soát 1–1.
- **Phương án dự phòng**: nếu FBO **không** cho tạo KH với mã truyền vào → dùng cách B, đơn của KH mới chờ đến khi có mã FAST.

## 11. Câu hỏi còn mở

1. FBO: có API tích hợp không (nhận đơn bán/chứng từ, tạo KH với mã truyền vào, trả tồn kho, công nợ, **hoá đơn bán và hàng trả lại**)? Chi phí mở API? Đầu mối kỹ thuật FAST?
2. Định dạng mã KH hiện tại trên FAST (tiền tố, độ dài) để chốt dải mã cho SeedGW.
3. Tồn kho cảnh báo theo kho nào: kho của chi nhánh phụ trách vùng hay tổng các kho?
4. Check-in: đã chốt 11/11/2026 (§9 mục 21). Còn mở ở [CHECK_IN_PLAN.md](CHECK_IN_PLAN.md) §9: nhà cung cấp địa chỉ, máy chủ tìm đường, giờ tự dừng ghi hành trình.
5. Mattermost: phiên bản và URL nội bộ; có cho SeedGW tạo bot account không.
6. Khách mới có bắt buộc qua Sales Admin duyệt trước khi sang FAST không? (Khuyến nghị: bật.)
7. Dashboard: danh sách vụ và thời gian từng vụ; số ngày N để coi là "đại lý không đặt hàng"; ai được giao chỉ tiêu; số liệu lịch sử cần nạp từ bao nhiêu năm để so cùng kỳ.
8. ~~Ảnh check-in lưu bao lâu?~~ Đã chốt 12/11/2026: ảnh 45 ngày, dòng check-in 18 tháng (§9 mục 22).
