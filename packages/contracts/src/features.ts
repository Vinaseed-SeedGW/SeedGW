// Tính năng tạm hold theo yêu cầu 19/11/2026: chỉ tiêu, công nợ, doanh thu (Thực bán). Chỉ tiêu bật lại 23/11/2026
// (K3, phần lượt ghé thăm và số đại lý được ghé); Thực bán vẫn ẩn tới khi nối FAST.
// Ẩn khỏi menu, trang, app và Tham số; dữ liệu và code giữ nguyên, đổi sang true là bật lại.
export const FEATURES = {
  /** Chỉ tiêu tháng tự đăng ký (K3a) và phiếu Chỉ tiêu trong Cần duyệt (A10b). A12 (09/12/2026) ẩn lại. */
  salesTargets: false,
  /** Công nợ và hạn mức từ FAST (S11). */
  debt: false,
  /** Doanh số Thực bán từ hoá đơn FAST (K2). */
  sales: false,
  /**
   * Lịch vụ (K3): ẩn 02/12/2026 theo yêu cầu, vì từ K8 Dashboard, Báo cáo chỉ lọc Từ ngày, Đến ngày nên
   * không trang nào dùng tới. Link cũ có kỳ Vụ quay về tháng này.
   */
  seasons: false,
  /**
   * A11 (07/12/2026): đại lý, khách hàng gộp thành Điểm check-in, chỉ Quản trị xem danh sách. Trang Kinh doanh ›
   * Đại lý, Khách hàng và tab Số điện thoại sai đã bỏ; dữ liệu giữ trong CSDL. Cờ còn để tìm kiếm nhanh, app cũ
   * biết phần khách hàng đã tắt.
   */
  customers: false,
  /** A11: bỏ Tuyến viếng thăm (đăng ký, duyệt, nhắc check-in theo tuyến). Dữ liệu tuyến giữ nguyên. */
  routePlans: false,
  /**
   * A12 (09/12/2026, quyết định 37): SeedGW chỉ phục vụ check-in. Bỏ Hub, đăng nhập vào thẳng Check-in; Dashboard,
   * Tổng quan, Báo cáo chuyển về tab Tổng hợp của Check-in.
   */
  hub: false,
  /** A12: trang Cần duyệt. Điểm mới duyệt ở Quản trị, Điểm check-in. */
  approvals: false,
  /** A12: trang Thông báo và chuông; thông báo đẩy trên app vẫn chạy. */
  notifications: false,
  /** A12: Vai trò và quyền, Vùng và tỉnh, Kết nối, Tính năng. Vai trò gán ở trang Tài khoản. */
  advancedAdmin: false,
  /**
   * A12: Hỗ trợ rút gọn thành Báo lỗi. Ẩn loại yêu cầu, mức độ, thời hạn theo giờ làm việc và trang Thống kê;
   * máy chủ vẫn tính thời hạn để bật lại là có số.
   */
  supportSla: false,
} as const;

/** Trang tạm ẩn: vào bằng đường dẫn cũng như không có quyền. */
export const HIDDEN_PATHS: readonly string[] = [
  ...(FEATURES.salesTargets ? [] : ['/kinh-doanh/chi-tieu']),
  ...(FEATURES.seasons ? [] : ['/quan-tri/lich-vu']),
  ...(FEATURES.routePlans ? [] : ['/kinh-doanh/tuyen-vieng-tham']),
  ...(FEATURES.approvals ? [] : ['/kinh-doanh/can-duyet']),
  ...(FEATURES.notifications ? [] : ['/thong-bao']),
  ...(FEATURES.advancedAdmin
    ? []
    : ['/quan-tri/vai-tro', '/quan-tri/vung-tinh', '/quan-tri/ket-noi', '/quan-tri/tinh-nang']),
  ...(FEATURES.supportSla ? [] : ['/quan-tri/ho-tro/thong-ke']),
];

export function isHiddenPath(pathname: string): boolean {
  return HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Tham số tạm ẩn khỏi trang Tham số; giá trị đã lưu giữ nguyên. */
export const HIDDEN_SETTING_KEYS: ReadonlySet<string> = new Set([
  ...(FEATURES.debt ? [] : ['debtWarningPercent', 'fastStockDebtSyncMinutes']),
  ...(FEATURES.sales ? [] : ['fastInvoiceSyncMinutes']),
  ...(FEATURES.routePlans
    ? []
    : [
        'routeWeeklyDeadlineHour',
        'routeDailyDeadlineHour',
        // Nhắc chưa check-in chỉ áp cho người có tuyến đã duyệt.
        'checkInReminderEnabled',
        'checkInReminderHour',
      ]),
  // A11: điểm check-in không còn cấp nên mốc lâu chưa ghé theo cấp không dùng nữa.
  'dealerUnvisitedDaysLevel1',
  'dealerUnvisitedDaysLevel2',
  'dealerUnvisitedDaysLevel3',
  ...(FEATURES.supportSla
    ? []
    : [
        'supportWorkStartHour',
        'supportWorkEndHour',
        'supportWorkDaysPerWeek',
        'supportFirstResponseHoursBlocker',
        'supportResolveHoursBlocker',
        'supportFirstResponseHoursMajor',
        'supportResolveHoursMajor',
        'supportFirstResponseHoursMinor',
        'supportResolveHoursMinor',
        'supportDueSoonPercent',
      ]),
]);
