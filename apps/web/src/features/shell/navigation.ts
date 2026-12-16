import {
  Bug,
  CalendarDays,
  ChartColumnBig,
  CircleHelp,
  FileCheck,
  Inbox,
  Layers,
  LifeBuoy,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Network,
  Plug,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { DepartmentSlug } from '@seedgw/contracts/departments';
import {
  GUIDE_PATH,
  MAP_PATH,
  PROFILE_PATH,
  SUMMARY_PATH,
  SUPPORT_PATH,
} from '@seedgw/contracts/landing';

export type NavTab = { label: string; href: string };
/** `tabs`: trang con hiện thành tab trong trang của mục. */
export type NavItem = { label: string; href: string; icon: LucideIcon; tabs?: NavTab[] };
export type NavGroup = { label: string; items: NavItem[] };

// 30/11/2026: gộp danh mục đại lý về một mục có tab. A11 (07/12/2026): đổi thành Điểm check-in, bỏ tab Số điện thoại sai.
export const DEALER_ADMIN_TABS: NavTab[] = [
  { label: 'Danh sách', href: '/quan-tri/diem-check-in' },
  { label: 'Điểm mới', href: '/quan-tri/diem-check-in/diem-moi' },
  { label: 'Duyệt toạ độ', href: '/quan-tri/diem-check-in/duyet-toa-do' },
  { label: 'Điểm trùng', href: '/quan-tri/diem-check-in/trung' },
];

/**
 * Menu chính trên thanh xanh (10/12/2026): bốn mục cho mọi vai trò, không dùng chữ Báo lỗi. Mục không có quyền tự
 * lọc khi dựng menu.
 */
export const MAIN_NAV: NavItem[] = [
  { label: 'Check-in', href: '/kinh-doanh/check-in', icon: MapPin },
  { label: 'Bản đồ', href: MAP_PATH, icon: MapIcon },
  { label: 'Tổng hợp', href: SUMMARY_PATH, icon: ChartColumnBig },
  { label: 'Hỗ trợ', href: SUPPORT_PATH, icon: LifeBuoy },
];

/** Trang mở từ menu tên người dùng ở góc phải (ngoài Quản trị hệ thống và Đăng xuất). */
export const USER_MENU_PAGES: NavItem[] = [
  { label: 'Hồ sơ của tôi', href: PROFILE_PATH, icon: UserRound },
  { label: 'Hướng dẫn sử dụng', href: GUIDE_PATH, icon: CircleHelp },
];

/**
 * Khu Quản trị hệ thống, mở từ menu tên người dùng. Mỗi nhóm là một menu thả xuống trên thanh thứ hai; Quản trị đơn
 * vị chỉ thấy mục mình có quyền, nhóm không còn mục nào thì ẩn.
 */
export const ADMIN_NAV: NavGroup[] = [
  {
    label: 'Người dùng',
    items: [
      { label: 'Tài khoản', href: '/quan-tri/tai-khoan', icon: UserCog },
      { label: 'Vai trò và quyền', href: '/quan-tri/vai-tro', icon: ShieldCheck },
      { label: 'Cơ cấu tổ chức', href: '/quan-tri/co-cau-to-chuc', icon: Network },
      { label: 'Đồng ý dữ liệu', href: '/quan-tri/dong-y', icon: FileCheck },
    ],
  },
  {
    label: 'Điểm check-in',
    items: DEALER_ADMIN_TABS.map((tab) => ({ ...tab, icon: MapPinned })),
  },
  {
    label: 'Cấu hình',
    items: [
      { label: 'Tham số', href: '/quan-tri/tham-so', icon: SlidersHorizontal },
      { label: 'Lịch vụ', href: '/quan-tri/lich-vu', icon: CalendarDays },
      { label: 'Vùng và tỉnh', href: '/quan-tri/vung-tinh', icon: MapIcon },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { label: 'Hộp hỗ trợ', href: '/quan-tri/ho-tro', icon: Inbox },
      { label: 'Nhật ký', href: '/quan-tri/nhat-ky', icon: ScrollText },
      { label: 'Lỗi hệ thống', href: '/quan-tri/loi-he-thong', icon: Bug },
      { label: 'Kết nối', href: '/quan-tri/ket-noi', icon: Plug },
      { label: 'Tính năng', href: '/quan-tri/tinh-nang', icon: Layers },
    ],
  },
];

/**
 * Đường dẫn cũ chỉ còn chuyển sang trang mới, không hiện trên menu: Báo lỗi sang Hỗ trợ (10/12/2026), Báo cáo sang
 * Tổng hợp (A12).
 */
export const LEGACY_REDIRECT_PATHS: readonly string[] = [
  '/kinh-doanh/bao-loi',
  '/kinh-doanh/bao-cao',
];

/** Mọi trang có trên menu: menu chính, menu tên người dùng, khu Quản trị. */
export function allNavPages(): NavTab[] {
  return [...MAIN_NAV, ...USER_MENU_PAGES, ...ADMIN_NAV.flatMap((group) => group.items)].map(
    ({ label, href }) => ({ label, href }),
  );
}

export function findNavItem(slug: DepartmentSlug, href: string): NavTab | undefined {
  return allNavPages().find((page) => page.href === href && href.startsWith(`/${slug}/`));
}
