# Hướng dẫn build và cài app SeedGW trên iPhone (Chế độ nhà phát triển) và Android (quét QR)

Các lệnh dưới đây chạy trực tiếp trong **PowerShell** hoặc **Terminal** tại thư mục gốc của dự án.

## Chuẩn bị một lần (trên máy chạy lệnh)

Đăng nhập tài khoản Expo (EAS) trước khi build hoặc lấy mã QR:

```powershell
cd apps/mobile
npx.cmd eas-cli login
```

---

## 1. Cài trên iPhone ở Chế độ nhà phát triển (Ad-hoc / Internal)

### Bước 1: Đăng ký thiết bị iPhone (chỉ làm 1 lần cho mỗi chiếc iPhone)

```powershell
pnpm app:dang-ky-iphone
```

Hoặc chạy thẳng bằng PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo dang-ky-iphone
```

1. Dùng **Camera của iPhone** quét mã QR hiện ra trên PowerShell -> mở Safari -> bấm **Cho phép** tải hồ sơ cấu hình.
2. Trên iPhone vào **Cài đặt -> Đã tải về hồ sơ -> Cài đặt** để gửi mã thiết bị (UDID) lên Apple Developer.
3. Bật chế độ nhà phát triển trên iPhone: **Cài đặt -> Quyền riêng tư & Bảo mật -> Chế độ nhà phát triển (Developer Mode) -> Bật** (máy sẽ khởi động lại 1 lần).

### Bước 2: Build bản iPhone mới và lấy mã QR cài trực tiếp

Bản **Test (SeedGW Thử)**:

```powershell
pnpm app:build:ios
```

Bản **Production (SeedGW chính thức)**:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo build -NenTang ios -Ban production -MoTrinhDuyet
```

Sau khi build xong, PowerShell tự động **vẽ mã QR cài đặt** ngay trong cửa sổ Terminal (và xuất thêm tệp HTML QR). Dùng Camera iPhone quét mã -> mở bằng Safari -> bấm **Install**.

---

## 2. Quét mã QR để tải app Android (APK)

Build bản Android APK mới và tự động hiện mã QR tải trực tiếp:

Bản **Test (SeedGW Thử)**:

```powershell
pnpm app:build:android
```

Bản **Production (SeedGW chính thức)**:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo build -NenTang android -Ban production -MoTrinhDuyet
```

Hoặc build **cả iPhone và Android cùng lúc**:

```powershell
pnpm app:build:all
```

Trên điện thoại Android: mở **Camera** (hoặc **Zalo -> Quét mã QR**), quét mã QR hiện trong PowerShell (hoặc trang HTML) để tải tệp `.apk` và cài đặt.

---

## 3. Hiện lại mã QR của bản build mới nhất (không cần build lại)

Khi đã build xong trên EAS và chỉ cần lấy lại mã QR cho đồng nghiệp quét:

```powershell
# Bản Test (vừa in QR ra Terminal, vừa mở trang HTML QR sắc nét):
pnpm app:qr

# Bản Production:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo qr -NenTang all -Ban production -MoTrinhDuyet
```

## 4. Cập nhật giao diện tức thì cho máy đã cài sẵn app (OTA Update)

Vì đợt nâng cấp giao diện không thêm thư viện native mới, các máy iPhone/Android đã cài sẵn bản 0.2.0 có thể nhận ngay giao diện mới mà không cần cài lại `.ipa`/`.apk`:

```powershell
# Cập nhật bản Test:
pnpm app:ota

# Cập nhật bản Production:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tai-app-mobile.ps1 -CheDo ota -Ban production -ThongDiep "Nang cap giao dien app dong nhat web"
```

Sau khi gửi xong, người dùng chỉ cần đóng hẳn và mở lại app 2 lần khi có mạng để nhận giao diện mới.
