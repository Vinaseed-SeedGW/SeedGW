import {
  Bug,
  FileCheck,
  CalendarDays,
  ClipboardCheck,
  FileChartColumn,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Map as MapIcon,
  MapPin,
  Network,
  Plug,
  Route,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Target,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { DepartmentSlug } from '@seedgw/contracts/departments';

export type NavTab = { label: string; href: string };
/** `tabs`: trang con hiện thành tab trong trang của mục, không hiện riêng trên menu. */
export type NavItem = { label: string; href: string; icon: LucideIcon; tabs?: NavTab[] };
export type NavGroup = { label?: string; items: NavItem[] };

// 30/11/2026: gộp 5 mục Danh mục về một mục Đại lý có tab, menu gọn hơn. Đường dẫn và quyền từng trang giữ nguyên.
export const DEALER_ADMIN_TABS: NavTab[] = [
  { label: 'Danh sách', href: '/quan-tri/dai-ly' },
  { label: 'Đại lý mới', href: '/quan-tri/dai-ly/dai-ly-moi' },
  { label: 'Duyệt toạ độ', href: '/quan-tri/dai-ly/duyet-toa-do' },
  { label: 'Đại lý trùng', href: '/quan-tri/dai-ly/trung' },
  { label: 'Số điện thoại sai', href: '/quan-tri/dai-ly/so-dien-thoai' },
];

export const DEPARTMENT_NAV: Record<DepartmentSlug, NavGroup[]> = {
  'kinh-doanh': [
    {
      label: 'Tổng quan',
      items: [
        { label: 'Dashboard', href: '/kinh-doanh/dashboard', icon: LayoutDashboard },
        { label: 'Cần duyệt', href: '/kinh-doanh/can-duyet', icon: ClipboardCheck },
      ],
    },
    {
      label: 'Đối tác',
      items: [
        { label: 'Chỉ tiêu', href: '/kinh-doanh/chi-tieu', icon: Target },
        { label: 'Đại lý', href: '/kinh-doanh/dai-ly', icon: Store },
        { label: 'Khách hàng', href: '/kinh-doanh/khach-hang', icon: Users },
      ],
    },
    {
      label: 'Thị trường',
      items: [
        { label: 'Tuyến viếng thăm', href: '/kinh-doanh/tuyen-vieng-tham', icon: Route },
        { label: 'Check-in', href: '/kinh-doanh/check-in', icon: MapPin },
      ],
    },
    {
      label: 'Đối soát',
      items: [{ label: 'Báo cáo', href: '/kinh-doanh/bao-cao', icon: FileChartColumn }],
    },
  ],
  'quan-tri': [
    {
      label: 'Tiếp nhận',
      items: [{ label: 'Hỗ trợ', href: '/quan-tri/ho-tro', icon: LifeBuoy }],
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
      items: [{ label: 'Đại lý', href: '/quan-tri/dai-ly', icon: Store, tabs: DEALER_ADMIN_TABS }],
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
