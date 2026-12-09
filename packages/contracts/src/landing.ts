// Tach khoi auth.ts de middleware khong phai dong goi zod.
// A12 (09/12/2026): bo Hub, dang nhap vao thang trang Check-in.
export const DEFAULT_LANDING_PATH = '/kinh-doanh/check-in';

/** A12: Dashboard, Tong quan, Bao cao chuyen ve tab Tong hop cua Check-in. */
export const SUMMARY_PATH = '/kinh-doanh/check-in?tab=tong-hop';

function toSameHostPath(target: string, host: string | undefined): string | null {
  if (!/^https?:\/\//i.test(target)) return target;
  if (!host) return null;
  try {
    const url = new URL(target);
    return url.host === host ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}

// Chi cho phep quay lai trang noi bo de tranh chuyen huong sang trang ngoai.
// Auth.js truyen callbackUrl dang URL day du nen can doi cung host ve duong dan.
export function safeLandingPath(target: string | null | undefined, host?: string): string {
  const path = target ? toSameHostPath(target, host) : null;
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    return DEFAULT_LANDING_PATH;
  }
  // Trang goc chi chuyen tiep sang trang dich. Dang nhap xong ma quay ve trang goc thi Next.js gap hai lan chuyen
  // huong lien tiep, gui lai form dang nhap va bao loi (27/11/2026), nen di thang toi trang dich.
  const pathname = path.split(/[?#]/)[0];
  if (pathname === '/' || pathname === '/hub') return DEFAULT_LANDING_PATH;
  return path;
}
