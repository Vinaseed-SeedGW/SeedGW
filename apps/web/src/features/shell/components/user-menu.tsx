import { CircleHelp, LogOut, Settings2, UserRound } from 'lucide-react';
import { GUIDE_PATH } from '@seedgw/contracts/landing';
import { AppShell } from '@seedgw/ui/app-shell';
import { logoutAction } from '@/server/actions/auth';

type UserMenuProps = {
  fullName: string;
  employeeCode: string;
  /** Lối vào khu Quản trị hệ thống; null khi vai trò không có trang quản trị nào. */
  adminHref: string | null;
  /** Các trang quản trị mở được, để menu sáng khi đang ở khu Quản trị. */
  adminHrefs: readonly string[];
  /** Số việc chờ trong khu Quản trị, ví dụ phiếu hỗ trợ chưa xử lý. */
  adminCount: number;
  pages: ReadonlyArray<{ label: string; href: string }>;
};

/** Chữ cái đầu của tên gọi (từ cuối của họ tên) cho ô tròn trên nút. */
function initial(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  return (words[words.length - 1]?.charAt(0) ?? '').toLocaleUpperCase('vi');
}

/** Tên người dùng ở góc phải thanh xanh, bấm mở Quản trị hệ thống, Hồ sơ của tôi, Đăng xuất. */
export function UserMenu({
  fullName,
  employeeCode,
  adminHref,
  adminHrefs,
  adminCount,
  pages,
}: UserMenuProps) {
  return (
    <AppShell.Dropdown
      ariaLabel={`Tài khoản ${fullName}`}
      label={
        <>
          <span className="relative flex size-8 flex-none items-center justify-center rounded-full bg-surface text-sm font-bold text-brand shadow-xs ring-2 ring-tech-mint-bright/55">
            {initial(fullName)}
            <span
              aria-hidden
              className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-tech-mint-bright ring-2 ring-brand"
            />
          </span>
          <span className="max-w-44 truncate max-sm:hidden">{fullName}</span>
        </>
      }
      hrefs={adminHrefs}
      count={adminCount}
      align="end"
      tone="bar"
    >
      <AppShell.DropdownNote>
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-9 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-brand to-tech-emerald text-sm font-bold text-primary-foreground shadow-xs"
          >
            {initial(fullName)}
          </span>
          <div className="min-w-0">
            <span className="block truncate font-bold text-text">{fullName}</span>
            <span className="block text-xs text-text-muted">Mã nhân viên {employeeCode}</span>
          </div>
        </div>
      </AppShell.DropdownNote>
      <AppShell.DropdownDivider />
      {adminHref ? (
        <AppShell.DropdownLink href={adminHref} count={adminCount}>
          <Settings2 aria-hidden />
          Quản trị hệ thống
        </AppShell.DropdownLink>
      ) : null}
      {pages.map((page) => (
        <AppShell.DropdownLink key={page.href} href={page.href}>
          {page.href === GUIDE_PATH ? <CircleHelp aria-hidden /> : <UserRound aria-hidden />}
          {page.label}
        </AppShell.DropdownLink>
      ))}
      <AppShell.DropdownDivider />
      <form action={logoutAction}>
        <button type="submit" className="app-dropdown-item text-danger hover:bg-danger-soft">
          <LogOut aria-hidden className="!text-danger" />
          Đăng xuất
        </button>
      </form>
    </AppShell.Dropdown>
  );
}
