import {
  Bug,
  FileCheck,
  CalendarDays,
  ClipboardCheck,
  Inbox,
  MessageSquareWarning,
  FileChartColumn,
  Layers,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Network,
  Plug,
  Route,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  UserCog,
  type LucideIcon,
} from 'lucide-react';
import type { DepartmentSlug } from '@seedgw/contracts/departments';
import { FEATURES } from '@seedgw/contracts/features';

export type NavTab = { label: string; href: string };

/** A12: trang Báo lỗi của người gửi. Quản trị hệ thống không gửi cho chính mình nên không thấy mục này. */
export const BUG_REPORT_PATH = '/kinh-doanh/bao-loi';
/** `tabs`: trang con hiện thành tab trong trang của mục, không hiện riêng trên menu. */
export type NavItem = { label: string; href: string; icon: LucideIcon; tabs?: NavTab[] };
export type NavGroup = { label?: string; items: NavItem[] };

// 30/11/2026: gộp danh mục đại lý về một mục có tab. A11 (07/12/2026): đổi thành Điểm check-in, bỏ tab Số điện thoại sai.
export const DEALER_ADMIN_TABS: NavTab[] = [
  { label: 'Danh sách', href: '/quan-tri/diem-check-in' },
  { label: 'Điểm mới', href: '/quan-tri/diem-check-in/diem-moi' },
  { label: 'Duyệt toạ độ', href: '/quan-tri/diem-check-in/duyet-toa-do' },
  { label: 'Điểm trùng', href: '/quan-tri/diem-check-in/trung' },
];

export const DEPARTMENT_NAV: Record<DepartmentSlug, NavGroup[]> = {
  'kinh-doanh': [
    {
      label: 'Phê duyệt',
      items: [{ label: 'Cần duyệt', href: '/kinh-doanh/can-duyet', icon: ClipboardCheck }],
    },
    {
      label: 'Thị trường',
      items: [
        // A11: Tuyến đã bỏ, mục ẩn theo HIDDEN_PATHS như Chỉ tiêu; giữ để bật lại không phải sửa menu.
        { label: 'Tuyến viếng thăm', href: '/kinh-doanh/tuyen-vieng-tham', icon: Route },
        { label: 'Check-in', href: '/kinh-doanh/check-in', icon: MapPin },
        { label: 'Chỉ tiêu', href: '/kinh-doanh/chi-tieu', icon: Target },
      ],
    },
    {
      label: 'Đối soát',
      items: [{ label: 'Báo cáo', href: '/kinh-doanh/bao-cao', icon: FileChartColumn }],
    },
    { items: [{ label: 'Báo lỗi', href: BUG_REPORT_PATH, icon: MessageSquareWarning }] },
  ],
  'quan-tri': [
    {
      label: 'Tiếp nhận',
      items: [{ label: 'Hộp báo lỗi', href: '/quan-tri/ho-tro', icon: Inbox }],
    },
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
      label: 'Danh mục',
      items: [
        {
          label: 'Điểm check-in',
          href: '/quan-tri/diem-check-in',
          icon: MapPinned,
          tabs: DEALER_ADMIN_TABS,
        },
      ],
    },
    {
      label: 'Quy định',
      items: [
        { label: 'Lịch vụ', href: '/quan-tri/lich-vu', icon: CalendarDays },
        { label: 'Vùng và tỉnh', href: '/quan-tri/vung-tinh', icon: MapIcon },
        { label: 'Tham số', href: '/quan-tri/tham-so', icon: SlidersHorizontal },
      ],
    },
    {
      label: 'Hệ thống',
      items: [
        { label: 'Kết nối', href: '/quan-tri/ket-noi', icon: Plug },
        { label: 'Nhật ký', href: '/quan-tri/nhat-ky', icon: ScrollText },
        { label: 'Lỗi hệ thống', href: '/quan-tri/loi-he-thong', icon: Bug },
        { label: 'Tính năng', href: '/quan-tri/tinh-nang', icon: Layers },
      ],
    },
  ],
};

/**
 * A12 (09/12/2026): bỏ Hub nên hai bộ phận dùng chung một menu; mục ẩn hoặc không có quyền tự lọc khi dựng menu.
 * Bật lại cờ `hub` thì mỗi bộ phận quay về menu riêng.
 */
const APP_NAV: NavGroup[] = [
  {
    items: [
      { label: 'Check-in', href: '/kinh-doanh/check-in', icon: MapPin },
      { label: 'Báo lỗi', href: BUG_REPORT_PATH, icon: MessageSquareWarning },
    ],
  },
  {
    label: 'Quản trị',
    items: [
      { label: 'Tài khoản', href: '/quan-tri/tai-khoan', icon: UserCog },
      {
        label: 'Điểm check-in',
        href: '/quan-tri/diem-check-in',
        icon: MapPinned,
        tabs: DEALER_ADMIN_TABS,
      },
      { label: 'Cơ cấu tổ chức', href: '/quan-tri/co-cau-to-chuc', icon: Network },
      { label: 'Tham số', href: '/quan-tri/tham-so', icon: SlidersHorizontal },
      { label: 'Đồng ý dữ liệu', href: '/quan-tri/dong-y', icon: FileCheck },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { label: 'Hộp báo lỗi', href: '/quan-tri/ho-tro', icon: Inbox },
      { label: 'Nhật ký', href: '/quan-tri/nhat-ky', icon: ScrollText },
      { label: 'Lỗi hệ thống', href: '/quan-tri/loi-he-thong', icon: Bug },
    ],
  },
];

export function sidebarNav(slug: DepartmentSlug): NavGroup[] {
  return FEATURES.hub ? DEPARTMENT_NAV[slug] : APP_NAV;
}

/** Mọi trang của một mục menu: trang chính và các tab. */
export function navItemPages(item: NavItem): NavTab[] {
  const tabs = (item.tabs ?? []).filter((tab) => tab.href !== item.href);
  return [{ label: item.label, href: item.href }, ...tabs];
}

export function findNavItem(slug: DepartmentSlug, href: string): NavTab | undefined {
  return DEPARTMENT_NAV[slug]
    .flatMap((group) => group.items.flatMap(navItemPages))
    .find((page) => page.href === href);
}
