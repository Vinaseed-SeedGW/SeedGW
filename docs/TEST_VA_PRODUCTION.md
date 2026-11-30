# Test và Production

Chốt 26/11/2026. Một kho mã duy nhất, hai nhánh, hai thư mục trên máy, hai máy chủ, hai bản app. Không chép code giữa hai thư mục: đồng bộ bằng `git merge`, nên bản Production luôn là đúng bản đã thử ở Test.

| | Test | Production |
|---|---|---|
| Dùng để | Thử bản sửa lỗi, tính năng mới | Người dùng làm việc hằng ngày |
| Nhánh git | `main` | `production` |
| Thư mục trên máy | `SEEDGW\Test` (kho mã chính) | `SEEDGW\Production` (git worktree) |
| Máy chủ | Máy chủ thử (`deploy/staging`) | Windows Server 2022 CDSV2 10.10.8.44, cài thẳng, IIS (`deploy/windows-test`, quyết định 35 ngày 30/11/2026) |
| Địa chỉ | Máy chủ thử | `https://seedgw.vinaseed.com.vn` |
| App | **SeedGW Thử**, mã gói `vn.vinaseed.seedgw.test` | **SeedGW**, mã gói `vn.vinaseed.seedgw` |
| Kênh cập nhật app | `thu-nghiem`, môi trường EAS `preview` | `production`, môi trường EAS `production` |
| Hồ sơ build EAS | `thu-nghiem` (Android), `testflight` (iPhone) | `production` (Android), `production-ios` (iPhone) |

Hai bản app cài song song trên cùng một điện thoại, mỗi bản đăng nhập máy chủ của mình. Cấu hình ở `apps/mobile/app.config.js` theo biến `APP_VARIANT` (`test` hoặc `production`); không đặt thì là bản Test.

Hai thư mục nằm cạnh nhau trong `SEEDGW`. Máy chủ thử, bản dev (`pnpm dev`) và phiên Claude Code chạy ở `SEEDGW\Test`.

## Quy trình một lần sửa

1. Làm trên nhánh việc `<ma-task>-<mo-ta>` trong thư mục `SEEDGW\Test`, `pnpm check` đạt.
2. Merge vào `main`. Đưa lên máy chủ thử; app gửi bản cập nhật kênh `thu-nghiem`:

   ```powershell
   cd apps/mobile
   $env:APP_VARIANT = 'test'; npx.cmd eas-cli update --channel thu-nghiem --environment preview --message "<nội dung>"
   ```

3. Thử trên SeedGW Thử và web máy chủ thử. Lỗi thì quay lại bước 1.
4. Đạt thì đưa sang Production, trong thư mục `SEEDGW\Production`:

   ```powershell
   git pull --ff-only origin production
   git merge --ff-only origin/main
   git push origin production
   ```

5. Cập nhật máy chủ thật theo `deploy/production/README.md` mục 6; app gửi bản cập nhật kênh `production` từ thư mục `SEEDGW\Production`:

   ```powershell
   cd apps/mobile
   $env:APP_VARIANT = 'production'; npx.cmd eas-cli update --channel production --environment production --message "<nội dung>"
   ```

Sửa gấp trên Production: vẫn sửa ở `main` trước, thử nhanh trên Test, rồi đưa sang như bước 4. Không sửa thẳng trên nhánh `production` để hai nhánh không lệch nhau.

## Tạo hai thư mục (đã làm 26/11/2026, ghi lại để làm trên máy khác)

```powershell
mkdir SEEDGW; cd SEEDGW
git clone https://github.com/Vinaseed-SeedGW/SeedGW.git Test
cd Test
pnpm install
git worktree add ..\Production production
cd ..\Production
pnpm install
```

Bản cập nhật app (`eas update`) phải gửi từ đúng thư mục của nhánh tương ứng, vì gói cập nhật lấy code trong thư mục đang đứng.

## Đồng bộ GitHub giữa nhiều máy

Chốt 30/11/2026. GitHub là nơi gặp nhau của các máy. Mọi thứ chạy qua `scripts/git-dong-bo.sh`; tệp này không đẩy đè (`--force`) và không tự trộn khi hai bên lệch nhau.

| Lúc nào | Việc | Cài ở |
|---|---|---|
| Mở phiên Claude Code | Kéo bản mới về `Test` và `Production` nếu nhập thẳng được | Hook `SessionStart`, `.claude/settings.json` |
| Claude xong mỗi lượt | Đẩy commit chưa lên GitHub của nhánh đang mở, nhánh việc mới thì đưa lên kèm `-u` | Hook `Stop`, `.claude/settings.json` |
| 30 phút một lần | Kéo về rồi đẩy lên, ghi nhật ký, hiện thông báo khi có vấn đề mới cần xử lý tay | Task Scheduler, `scripts/dong-bo-github.ps1` |

Quy tắc kéo và đẩy:

- Chỉ kéo khi nhập thẳng được (fast-forward). Tệp đang sửa dở bị đè thì git tự dừng, không mất gì.
- Máy này và GitHub cùng có commit mới khác nhau thì để nguyên, ghi vào nhật ký. Lần làm việc sau Claude trộn tay và chạy `pnpm check`.
- Nhánh `main` hoặc `production` không mở ở thư mục nào thì cập nhật thẳng theo GitHub.
- Nhánh việc cũ đã merge không bị đẩy lại. Chỉ nhánh đang mở có commit riêng mới được đưa lên.
- Mỗi lần đẩy `main` thì CI chạy và tự triển khai lên máy chủ thử. Máy chủ thử ngừng thì bước triển khai báo đỏ trên GitHub, code vẫn lên đủ.

Cài trên mỗi máy, một lần, sau khi đã tạo hai thư mục như mục trên và đã đăng nhập GitHub (lần `git push` đầu tiên hiện cửa sổ đăng nhập):

```powershell
cd SEEDGW\Test
powershell -ExecutionPolicy Bypass -File scripts\cai-lich-dong-bo.ps1
```

Đổi nhịp: thêm `-Phut 15`. Nhật ký ở `%LOCALAPPDATA%\SeedGW\dong-bo.log`. Chạy tay ngay: `Start-ScheduledTask -TaskName 'SeedGW - Dong bo GitHub'`. Gỡ lịch: `Unregister-ScheduledTask -TaskName 'SeedGW - Dong bo GitHub' -Confirm:$false`.

Máy chủ Windows CDSV2 có lịch riêng cho thư mục triển khai, `deploy/windows-test/dong-bo-git.ps1` (chỉ nhánh `main`, tên lịch `SeedGW dong bo git`). Không cài `scripts\cai-lich-dong-bo.ps1` lên máy chủ.

Lịch không đánh thức máy. Máy tắt hoặc ngủ thì lần bị lỡ chạy ngay khi máy thức và đã đăng nhập. Lần trước chưa xong thì bỏ qua lần sau. Cùng một lỗi chỉ thông báo một lần.

## Việc cần làm một lần cho hai bản app

- Firebase (dự án `seedgw-vinaseed`): thêm app Android `vn.vinaseed.seedgw.test`, tải tệp `google-services.json` mới (có cả hai app) lên biến dạng tệp `GOOGLE_SERVICES_JSON` của cả môi trường EAS `preview` và `production`.
- EAS môi trường `production`: tạo `EXPO_PUBLIC_API_URL=https://seedgw.vinaseed.com.vn` khi máy chủ thật đã chạy.
- EAS hai môi trường: tạo biến `APP_VARIANT` (`test` ở `preview`, `production` ở `production`) để bản cập nhật không cần đặt tay.
- App Store Connect: tạo thêm app `vn.vinaseed.seedgw.test` khi phát bản Test cho iPhone.
- Build lần đầu: hồ sơ `thu-nghiem` cho SeedGW Thử, hồ sơ `production` cho SeedGW. Máy đang cài app SeedGW cũ (kênh `thu-nghiem`) cài bản Production đè lên được, giữ dữ liệu; bản Test cài thêm bên cạnh.
