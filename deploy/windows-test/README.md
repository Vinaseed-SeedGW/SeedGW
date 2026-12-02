# Máy chủ TEST SeedGW trên Windows Server

Chốt 26/11/2026: máy chủ TEST là **Windows Server 2022 `CDSV2` (10.10.8.44)**, 8 vCPU, 16 GB RAM (nâng từ 4 vCPU, 8 GB ngày 02/12/2026), site IIS `SeedGWTEST`, tên miền `seedgwtest.vinaseed.com.vn`. Khác bản production (máy ảo Ubuntu + Docker, `deploy/production`), ở đây SeedGW **chạy thẳng trên Windows**, không dùng Docker.

```
Điện thoại, trình duyệt
        |  https://seedgwtest.vinaseed.com.vn
        v
        |  (DNS: Cloudflare chỉ trả lời tên miền -> IP, chế độ DNS only, không có dữ liệu đi qua)
        |  HTTPS thẳng tới IP công khai công ty, router chuyển cổng 443 (và 80) về 10.10.8.44
        v
IIS (site SeedGWTEST, chứng chỉ Let's Encrypt, URL Rewrite + ARR thay Caddy)
   |-- /seedgw-photos/*  -> MinIO      127.0.0.1:9000   (dịch vụ seedgw-minio)
   '-- còn lại           -> web Next.js 127.0.0.1:3000  (dịch vụ seedgw-web)
                            worker      (dịch vụ seedgw-worker)
                            PostgreSQL 16 127.0.0.1:5432 (dịch vụ seedgw-postgres)
                            Redis        127.0.0.1:6379 (dịch vụ seedgw-redis)
```

Mọi dịch vụ chỉ nghe `127.0.0.1`, chạy bằng tài khoản `NT AUTHORITY\NetworkService`, tự bật khi máy khởi động và tự bật lại khi lỗi.

## Tệp trong thư mục này

| Tệp | Dùng để |
|---|---|
| `cai-dat-may.ps1` | Cài một lần: Node.js 22, pnpm, Git, PostgreSQL 16, Redis, MinIO (build từ nguồn vì MinIO đã ngừng phát hành bản chạy sẵn), tạo `C:\SeedGW\config\seedgw.env` với khoá ngẫu nhiên mới |
| `trien-khai.ps1` | Triển khai, cập nhật bản mới: build, migration, đổi bản, kiểm tra `/api/health`, tự quay về bản trước nếu lỗi |
| `cau-hinh-iis.ps1` | Cài URL Rewrite + ARR, cấu hình site `SeedGWTEST`, mở tường lửa cổng 80, 443, gắn chứng chỉ nếu đã có |
| `cap-https.ps1` | Xin chứng chỉ Let's Encrypt bằng win-acme, gắn vào IIS, tự gia hạn |
| `deploy-seedgw-local.ps1` | **Một lệnh**: cài máy, build (lần đầu hoặc `-BuildLai`), mở bằng `https://seedgw.vinaseed.com.vn` qua IIS trên chính máy này |
| `doi-dia-chi.ps1` | Đổi địa chỉ người dùng mở SeedGW (tên miền chỉ trên máy này, IP trong mạng nội bộ, hoặc tên miền thật), cấu hình IIS, chứng chỉ, bật lại web |
| `web.config` | Mẫu cấu hình site IIS (script ghi vào `C:\SeedGW\iis`) |
| `sao-luu.ps1` | Sao lưu database và ảnh, đặt lịch mỗi đêm |
| `common.ps1` | Hàm dùng chung |

## Thư mục trên máy

| Đường dẫn | Nội dung |
|---|---|
| `C:\SeedGW\config\seedgw.env` | Biến môi trường, khoá bí mật. Chỉ Administrators sửa được. **Không chép sang máy khác** |
| `C:\SeedGW\releases\<ngày giờ>` | Mỗi lần triển khai một bản, giữ 3 bản gần nhất |
| `C:\SeedGW\current` | Điểm nối tới bản đang chạy |
| `C:\SeedGW\data` | Dữ liệu PostgreSQL, Redis, MinIO |
| `C:\SeedGW\logs` | Log các dịch vụ (`seedgw-web.out.log`, `seedgw-web.err.log`, ...) |
| `C:\SeedGW\iis` | Thư mục site IIS, chỉ chứa `web.config` (không để mã nguồn trong thư mục web) |
| `C:\SeedGW\backup` | Bản sao lưu |

## Dựng lần đầu

Mở PowerShell bằng **Run as administrator**, đứng ở thư mục gốc mã nguồn:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cai-dat-may.ps1
```

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\trien-khai.ps1 -Source . -Seed
```

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cau-hinh-iis.ps1
```

`-Seed` tạo quyền, vai trò và các tài khoản mẫu `ADMIN`, `QT001`, `KD001`, `CS001`, `QL001`, `LD001`. Mật khẩu là `SEED_PASSWORD` trong `C:\SeedGW\config\seedgw.env`. Đăng nhập xong nên đổi mật khẩu `ADMIN`.

## Đang dùng: `https://seedgw.vinaseed.com.vn` trên chính máy chủ này

Chốt 27/11/2026: mở SeedGW bằng tên miền **https://seedgw.vinaseed.com.vn** qua IIS, **chỉ trên trình duyệt của máy chủ này** (Chrome, Edge), chưa ra Internet, chưa cần IT hay Cloudflare. Mở PowerShell bằng **Run as administrator**:

```powershell
cd C:\inetpub\wwwroot\SeedGW-main
```

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\deploy-seedgw-local.ps1
```

Có code mới thì thêm `-BuildLai`; máy mới, database trống thì thêm `-Seed` (tạo tài khoản mẫu). Script:

1. `cai-dat-may.ps1`: cài phần còn thiếu (đã có thì bỏ qua, không dừng dịch vụ).
2. `trien-khai.ps1`: build, migration, bật web, worker (lần đầu hoặc `-BuildLai`).
3. `doi-dia-chi.ps1 -Url https://seedgw.vinaseed.com.vn -ChiMayNay`:
   - thêm `127.0.0.1 seedgw.vinaseed.com.vn` vào `C:\Windows\System32\drivers\etc\hosts` (bản cũ lưu ở `hosts.truoc-seedgw`);
   - tạo chứng chỉ tự ký cho tên miền (Local Computer › Personal, tên "SeedGW TEST seedgw.vinaseed.com.vn", hạn 2 năm) và thêm vào Trusted Root của máy này, nên trình duyệt không cảnh báo;
   - binding IIS `http`/`https` (SNI) cho tên miền trên site `SeedGWTEST`, gỡ binding theo IP cũ, chuyển HTTP sang HTTPS;
   - đặt `AUTH_URL`, `S3_PUBLIC_ENDPOINT` = `https://seedgw.vinaseed.com.vn`, bật lại web, worker, kiểm tra `/api/health`.

Máy khác trong mạng muốn mở được: thêm dòng `10.10.8.44 seedgw.vinaseed.com.vn` vào file hosts của máy đó (hoặc IT thêm trên DNS nội bộ DC01), và cài tệp `C:\SeedGW\chung-chi\seedgw-test-seedgw.vinaseed.com.vn.cer` vào Trusted Root Certification Authorities. Ngoài Internet `seedgw.vinaseed.com.vn` chưa có bản ghi DNS, nên điện thoại và app chưa vào được.

## Cách khác: test trong mạng nội bộ bằng IP, `https://10.10.8.44`

Mọi máy trong mạng công ty mở được mà không cần sửa file hosts: `doi-dia-chi.ps1 -Url https://10.10.8.44` (thay cho chế độ tên miền ở trên, một lúc chỉ dùng một địa chỉ).

**Không dùng `http://10.10.8.44`:** trình duyệt chỉ cho dùng `crypto.subtle`, `crypto.randomUUID` trên HTTPS (hoặc `localhost`). Next.js cần `crypto.subtle` mỗi lần chuyển trang, nên chạy HTTP bằng IP thì vừa đăng nhập xong đã ra trang "Đã xảy ra lỗi".

Đã làm bằng:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\doi-dia-chi.ps1 -Url https://10.10.8.44
```

Script đặt `AUTH_URL`, `S3_PUBLIC_ENDPOINT` = `https://10.10.8.44` trong `seedgw.env`, tạo chứng chỉ tự ký cho IP 10.10.8.44 (hạn 2 năm, Local Computer › Personal, tên "SeedGW TEST 10.10.8.44"), thêm binding IIS `http` và `https` theo IP cho site `SeedGWTEST`, bật chuyển HTTP sang HTTPS, bật lại web, worker.

**Chứng chỉ tự ký:** trình duyệt báo "Kết nối không riêng tư" vì chứng chỉ không do tổ chức công cộng cấp. Để hết cảnh báo, cài tệp khoá công khai `C:\SeedGW\chung-chi\seedgw-test-10.10.8.44.cer` vào **Trusted Root Certification Authorities** của máy cần vào: mở tệp › Install Certificate › Local Machine › Place all certificates in the following store › Trusted Root Certification Authorities. IT có thể phát cho cả công ty bằng Group Policy. Trên chính máy chủ: chạy lại `doi-dia-chi.ps1 -Url https://10.10.8.44 -TinChungChiTrenMayNay`.

Giới hạn:

- App điện thoại chưa dùng được: điện thoại không tin chứng chỉ tự ký. Cần HTTPS bằng tên miền (mục dưới).
- Chỉ máy trong mạng công ty vào được.

Chuyển sang tên miền khi cần đưa ra Internet: làm mục dưới, chạy `cap-https.ps1`, rồi `doi-dia-chi.ps1 -Url https://seedgwtest.vinaseed.com.vn`.

## Đồng bộ mã nguồn với GitHub

Từ 30/11/2026 thư mục `C:\inetpub\wwwroot\SeedGW-main` là kho git theo nhánh `main` của `Vinaseed-SeedGW/SeedGW`. Sửa code xong thì commit và đẩy lên `main` ngay. Lịch **SeedGW dong bo git** chạy 30 phút một lần (`dong-bo-git.ps1`): kéo commit mới từ GitHub về, rồi đẩy commit của máy này lên. Script không tự commit thay đổi đang làm dở, không đẩy đè, không đụng nhánh `production`. Đang ở nhánh khác, đang rebase hoặc xung đột thì bỏ qua lần đó và ghi vào `C:\SeedGW\logs\dong-bo-git.log`.

Lịch chạy bằng tài khoản đang đăng nhập máy, dùng thông tin đăng nhập GitHub đã lưu trong Git Credential Manager. Đăng nhập GitHub một lần (cửa sổ trình duyệt hiện ra, người quản trị tự đăng nhập):

```powershell
git -C C:\inetpub\wwwroot\SeedGW-main push origin main
```

Đồng bộ mã nguồn không tự triển khai lên máy chủ. Muốn chạy bản mới thì chạy `trien-khai.ps1 -Source C:\inetpub\wwwroot\SeedGW-main`.

## Ra Internet và HTTPS (đi thẳng vào máy, không qua Cloudflare proxy)

Chốt 27/11/2026: ảnh check-in là ảnh cá nhân, nên người dùng kết nối **thẳng** vào máy này; dữ liệu mã hoá từ điện thoại hoặc trình duyệt tới IIS, không đi qua bên thứ ba. Đăng nhập web chỉ chạy qua HTTPS (cookie có cờ Secure). Từ 30/11/2026 máy này là máy chủ chính thức (quyết định 35), tên miền là `https://seedgw.vinaseed.com.vn`, app bản SeedGW (production) trỏ về đây.

**Vì sao vẫn cần Cloudflare cho DNS:** tên miền `vinaseed.com.vn` đăng ký nameserver ở Cloudflare (`anirban`, `robin.ns.cloudflare.com`), nên mọi máy ngoài Internet đều hỏi Cloudflare tên `seedgw` ứng với IP nào. Ở chế độ **DNS only** (mây xám) Cloudflare chỉ trả lời IP, không có dữ liệu nào đi qua Cloudflare. DNS nội bộ `10.10.8.20` (DC01) không thay được việc này: nó chỉ phục vụ máy trong mạng công ty, và hiện chuyển câu hỏi về `vinaseed.com.vn` sang Cloudflare.

**Việc của IT, theo thứ tự:**

| # | Ở đâu | Việc |
|---|---|---|
| 1 | Router, tường lửa công ty (cổng mặc định `10.10.8.254`) | Chuyển cổng (NAT, port forwarding) TCP **443** và **80** từ IP công khai về `10.10.8.44`. Cho biết IP công khai dùng cho việc này (IP đi ra Internet của máy hiện là `116.97.240.18`). Nên giữ nguyên IP nguồn của người dùng khi chuyển (không SNAT), nếu không mọi người dùng sẽ cùng một IP và bị chặn đăng nhập theo IP cùng lúc |
| 2 | Cloudflare › DNS | Bản ghi `A`, tên `seedgw`, giá trị là IP công khai ở bước 1, **Proxy status: DNS only** (mây xám) |
| 3 | DNS nội bộ DC01 (`10.10.8.20`), không bắt buộc | Để máy trong công ty vào thẳng 10.10.8.44 (router nhiều khi không cho máy nội bộ gọi vào IP công khai của chính nó): DNS Manager › Forward Lookup Zones › New Zone › Primary, tên zone `seedgw.vinaseed.com.vn`, trong zone thêm bản ghi A để trống tên (same as parent) → `10.10.8.44`. Không tạo zone `vinaseed.com.vn` vì sẽ che mất các bản ghi khác của công ty |
| 4 | VMware | Đã xong 02/12/2026: nâng CDSV2 lên 8 vCPU, 16 GB RAM. Còn: thêm một ổ dữ liệu khoảng 300 đến 400 GB cho ảnh check-in và sao lưu |
| 5 | Máy chủ tệp hoặc NAS | Một thư mục mạng để sao lưu hằng đêm ra ngoài máy này |

**Chứng chỉ HTTPS:** Vinaseed đã có chứng chỉ cho đuôi `vinaseed.com.vn` (cần là chứng chỉ `*.vinaseed.com.vn` hoặc có tên `seedgw.vinaseed.com.vn`). IT xuất tệp `.pfx` **kèm khoá riêng** từ máy đang giữ chứng chỉ, chép vào máy này (ví dụ `C:\SeedGW\chung-chi\vinaseed.pfx`), mật khẩu tệp gửi riêng. Người quản trị tự chạy lệnh dưới bằng PowerShell **Run as administrator**; script tự hỏi mật khẩu tệp, nạp vào Local Computer › Personal, gắn vào binding `https` của site thay cho chứng chỉ tự ký:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\cau-hinh-iis.ps1 -PfxPath C:\SeedGW\chung-chi\vinaseed.pfx
```

Nạp xong thì xoá tệp `.pfx` khỏi ổ đĩa. Kiểm tra từ điện thoại đi 4G: `https://seedgw.vinaseed.com.vn/api/health` ra `"status":"ok"`. Từ lúc này không chạy `doi-dia-chi.ps1 -ChiMayNay` nữa, vì tham số đó gắn lại chứng chỉ tự ký. Chứng chỉ công ty hết hạn thì nạp tệp mới bằng đúng lệnh trên.

`cap-https.ps1` (Let's Encrypt) chỉ để dự phòng khi không dùng được chứng chỉ của công ty.

**Phía máy chủ (đã làm bằng `cau-hinh-iis.ps1`):**

- Tường lửa Windows mở cổng 80, 443 (quy tắc `SeedGW HTTP 80`, `SeedGW HTTPS 443`). PostgreSQL, Redis, MinIO, web Next.js chỉ nghe `127.0.0.1`, không vào được từ ngoài.
- IIS ghi đè `X-Forwarded-For`, `X-Forwarded-Proto` bằng IP và giao thức thật của kết nối, nên người dùng không giả IP để lách giới hạn đăng nhập sai.
- Link ảnh có chữ ký gắn `Cache-Control: private, no-store`, trình duyệt và proxy trung gian không lưu lại ảnh.
- Let's Encrypt xác minh qua `http://seedgwtest.vinaseed.com.vn/.well-known/acme-challenge/` bằng chế độ `selfhosting` của win-acme (HTTP.sys trả lời trước IIS).

Có chứng chỉ `*.vinaseed.com.vn` mua sẵn thì dùng thay Let's Encrypt: `cau-hinh-iis.ps1 -PfxPath <tệp .pfx>` (script hỏi mật khẩu pfx).

## Cập nhật bản mới

Chép mã nguồn mới vào máy (hoặc `git pull` nếu dùng Git), rồi:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\trien-khai.ps1 -Source .
```

Trước lần cập nhật có migration, chạy `sao-luu.ps1`. Web dừng khoảng 10 đến 30 giây lúc đổi bản. Bản mới không qua được `/api/health` thì script tự quay về bản trước.

Quay về bản trước bằng tay:

```powershell
Stop-Service seedgw-web, seedgw-worker
```

```powershell
cmd /c rmdir C:\SeedGW\current; New-Item -ItemType Junction -Path C:\SeedGW\current -Target C:\SeedGW\releases\<ngày giờ bản cũ>
```

```powershell
Start-Service seedgw-web, seedgw-worker
```

## Sao lưu

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows-test\sao-luu.ps1 -DatLich
```

Đặt lịch 1:30 mỗi đêm, lưu vào `C:\SeedGW\backup`, giữ 14 ngày. Nên đổi `-BackupDir` sang ổ hoặc máy khác.

## Vận hành

| Việc | Lệnh |
|---|---|
| Trạng thái | `Get-Service seedgw-*` |
| Kiểm tra sức khoẻ | `Invoke-RestMethod http://127.0.0.1:3000/api/health` |
| Log web | `Get-Content C:\SeedGW\logs\seedgw-web.err.log -Tail 100` |
| Khởi động lại web | `Restart-Service seedgw-web` |
| Đổi biến môi trường | Sửa `C:\SeedGW\config\seedgw.env`, rồi `Restart-Service seedgw-web, seedgw-worker` |

Bật km theo đường đi (OSRM) chưa làm trên máy này: OSRM chỉ có bản Linux và cần khoảng 6 GB RAM lúc chuẩn bị bản đồ. Để trống `OSRM_URL` thì km tính theo GPS.
