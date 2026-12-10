import { FEATURES, HIDDEN_PATHS, HIDDEN_SETTING_KEYS } from './features';

export type FeatureStatus = 'ACTIVE' | 'HIDDEN' | 'IN_PROGRESS';

export type FeatureArea = 'SALES' | 'ADMIN' | 'MOBILE' | 'INTEGRATION' | 'PLATFORM';

export type FeaturePlatform = 'WEB' | 'APP' | 'BOTH';

export type FeatureFlagKey = keyof typeof FEATURES;

export type SystemFeatureItem = {
  id: string;
  code: string;
  name: string;
  area: FeatureArea;
  status: FeatureStatus;
  platform: FeaturePlatform;
  summary: string;
  href?: string;
  flagKey?: FeatureFlagKey;
  hiddenSettings?: readonly string[];
  note?: string;
};

export const FEATURE_STATUS_LABEL: Record<FeatureStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  HIDDEN: 'Đang tạm ẩn',
  IN_PROGRESS: 'Đang hoàn thiện',
};

export const FEATURE_AREA_LABEL: Record<FeatureArea, string> = {
  SALES: 'Kinh doanh và thị trường',
  ADMIN: 'Quản trị và hỗ trợ',
  MOBILE: 'App điện thoại',
  INTEGRATION: 'Kết nối và đồng bộ',
  PLATFORM: 'Nền tảng và vận hành',
};

export const FEATURE_PLATFORM_LABEL: Record<FeaturePlatform, string> = {
  WEB: 'Web',
  APP: 'App',
  BOTH: 'Web và App',
};

export const HIDDEN_SETTING_LABEL: Record<string, string> = {
  debtWarningPercent: 'Ngưỡng cảnh báo công nợ (%)',
  fastStockDebtSyncMinutes: 'Chu kỳ đồng bộ công nợ đại lý (phút)',
  fastInvoiceSyncMinutes: 'Chu kỳ đồng bộ hoá đơn bán và hàng trả lại (phút)',
  routeWeeklyDeadlineHour: 'Hạn đăng ký tuyến tuần',
  routeDailyDeadlineHour: 'Hạn đăng ký tuyến ngày',
  dealerUnvisitedDaysLevel1: 'Đại lý cấp 1 lâu chưa ghé thăm sau (ngày)',
  dealerUnvisitedDaysLevel2: 'Đại lý cấp 2 lâu chưa ghé thăm sau (ngày)',
  dealerUnvisitedDaysLevel3: 'Đại lý cấp 3 lâu chưa ghé thăm sau (ngày)',
};

export const FEATURE_FLAG_LABEL: Record<FeatureFlagKey, string> = {
  salesTargets: 'Chỉ tiêu tháng (lượt ghé thăm, đại lý được ghé)',
  debt: 'Công nợ và hạn mức đại lý từ FAST',
  sales: 'Doanh số Thực bán từ hoá đơn FAST',
  seasons: 'Lịch vụ',
  customers: 'Khách hàng nông dân, hợp tác xã (đã gộp vào Điểm check-in)',
  routePlans: 'Tuyến viếng thăm',
  hub: 'Hub, Dashboard, Báo cáo (A12 gộp vào tab Tổng hợp của Check-in)',
  approvals: 'Cần duyệt',
  notifications: 'Trang Thông báo và chuông trên web',
  advancedAdmin: 'Vai trò và quyền, Vùng và tỉnh, Kết nối, Tính năng',
  supportSla: 'Loại, mức độ, thời hạn và Thống kê của Hỗ trợ',
};

function flagStatus(key: FeatureFlagKey): FeatureStatus {
  return FEATURES[key] ? 'ACTIVE' : 'HIDDEN';
}

/**
 * Danh mục tổng hợp tính năng SeedGW cho Quản trị hệ thống: phần đang hoạt động,
 * phần đang ẩn theo cờ trong features.ts và phần đang hoàn thiện / thử thực tế.
 */
export function getSystemFeatures(): readonly SystemFeatureItem[] {
  return [
    {
      id: 'hub-global-search',
      code: 'F1, D3',
      name: 'Hub, việc cần làm và tìm nhanh Ctrl K',
      area: 'PLATFORM',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Trang Hub chia 2 bộ phận Kinh doanh, Quản trị, số việc chờ thật theo vai trò và ô tìm nhanh đại lý, khách hàng, tài khoản, mã HT.',
      href: '/hub',
      note: 'Đã nghiệm thu 5 vai trò trên CDSV2 ngày 30/11/2026.',
    },
    {
      id: 'notifications',
      code: 'D4, M7',
      name: 'Trung tâm thông báo và thông báo đẩy',
      area: 'PLATFORM',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Chuông thông báo trên thanh trên, trang Thông báo lọc chưa đọc, nhắc chưa check-in lúc 10:00 và đẩy thông báo qua Expo.',
      href: '/thong-bao',
      note: 'Phần web đã nghiệm thu 30/11; còn thử nhận thông báo đẩy trên Android thật.',
    },
    {
      id: 'check-in-report-map',
      code: 'V2, V2b, M4, M5',
      name: 'Báo cáo check-in, bản đồ hành trình và cờ nghi vấn',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Theo dõi lượt ghé thăm kèm ảnh có dấu giờ máy chủ và địa chỉ, bản đồ vết GPS trong ngày, xuất Excel và gắn cờ xa đại lý, di chuyển bất thường, máy root.',
      href: '/kinh-doanh/check-in',
    },
    {
      id: 'dashboard-sales',
      code: 'K0, K1, K4, K7, K8',
      name: 'Dashboard tập trung check-in (mở ngay từ Hub)',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Thay thế Tổng quan điều hành ngay trên Hub: lượt ghé thăm, độ phủ đại lý theo cấp và đơn vị, cường độ ngày đi thị trường, tỉ lệ check-in chuẩn và chi tiết cờ, nộp tuyến đúng hạn, đại lý Cấp 1 đúng chu kỳ và xếp hạng nhân viên.',
      href: '/dashboard',
      note: 'Đã chuyển ra ngay trên Hub và bổ sung chỉ tiêu kỷ luật check-in ngày 30/11/2026.',
    },
    {
      id: 'company-hub-fast-api',
      code: 'API v1',
      name: 'Đầu chờ API v1 kết nối Hub Công ty và webhook FAST',
      area: 'INTEGRATION',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Cung cấp /api/v1/hub/manifest, /api/v1/hub/summary, /api/v1/hub/dashboard cho Hub tổng công ty và /api/v1/fast/status, /api/v1/fast/webhook cho FAST.',
      href: '/quan-tri/ket-noi',
      note: 'Đã sẵn sàng; chỉ cần cấu hình COMPANY_HUB_API_KEY hoặc FAST_WEBHOOK_SECRET trong seedgw.env để bật.',
    },
    {
      id: 'sales-reports',
      code: 'K5',
      name: 'Báo cáo Kinh doanh và xuất Excel',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Tổng hợp số liệu theo nhân viên, theo đơn vị và theo đại lý với bộ lọc dùng chung Dashboard và xuất Excel đầy đủ.',
      href: '/kinh-doanh/bao-cao',
    },
    {
      id: 'route-plans',
      code: 'S8, A10b',
      name: 'Tuyến viếng thăm và luồng phê duyệt',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Đăng ký tuyến theo tuần hoặc theo ngày trên web, phê duyệt qua Quản lý và Lãnh đạo đơn vị, mở chỉ đường Google Maps trên app.',
      href: '/kinh-doanh/tuyen-vieng-tham',
    },
    {
      id: 'sales-targets',
      code: 'K3, K3a',
      name: 'Chỉ tiêu tháng (lượt, đại lý, ngày đi thị trường, % tuyến)',
      area: 'SALES',
      status: flagStatus('salesTargets'),
      platform: 'BOTH',
      summary:
        'Giao chỉ tiêu tháng cho đơn vị, nhân viên (nhập tay hoặc Excel) hoặc nhân viên tự đăng ký duyệt: lượt ghé thăm, số đại lý được ghé, số ngày đi thị trường và tỉ lệ hoàn thành tuyến (%).',
      href: FEATURES.salesTargets ? '/kinh-doanh/chi-tieu' : undefined,
      flagKey: 'salesTargets',
      note: 'Đã bổ sung chỉ tiêu số ngày đi thị trường và % hoàn thành tuyến ngày 30/11/2026.',
    },
    {
      id: 'dealers-web-proposals',
      code: 'A7, A7b, A7c, M10, M10b, M10c',
      name: 'Danh mục đại lý, thêm đại lý trên web và duyệt đề xuất',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Quản lý hơn 15.800 đại lý theo 34 tỉnh mới và 3.321 xã, phường; thêm đại lý trên web và app, duyệt đề xuất, duyệt toạ độ, gộp trùng và sửa số điện thoại sai.',
      href: '/quan-tri/diem-check-in',
      note: 'Đã nghiệm thu M10c đủ 5 vai trò trên CDSV2 ngày 30/11/2026.',
    },
    {
      id: 'customers',
      code: 'S1',
      name: 'Khách hàng (nông dân, hợp tác xã)',
      area: 'SALES',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Danh sách, hồ sơ, cây trồng, diện tích (ha), đại lý hay mua, lịch sử viếng thăm và trạng thái Ngừng hoạt động; chọn khách hàng khi check-in trên app.',
      href: '/kinh-doanh/khach-hang',
      note: 'Web đạt 30/11, chọn khách hàng khi check-in trên iPhone đạt 02/12, thêm trạng thái Ngừng hoạt động 03/12/2026.',
    },
    {
      id: 'support-desk',
      code: 'T1-T6',
      name: 'Hỗ trợ (hộp chung đơn vị, chuyển lên, email, SSE)',
      area: 'ADMIN',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'CBNV gửi yêu cầu Hỗ trợ ở menu, chân trang web hoặc app; Quản trị đơn vị tiếp nhận, trả lời, chuyển lên Quản trị hệ thống; email báo quản trị qua worker (A12).',
      href: '/quan-tri/ho-tro',
    },
    {
      id: 'users-roles-org',
      code: 'A1, A2, A2b-d, A3, F3b',
      name: 'Tài khoản, 5 vai trò, cơ cấu tổ chức và đăng nhập thay',
      area: 'ADMIN',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Quản lý 291 nhân viên, nhập/xuất Excel, 5 vai trò theo phạm vi dữ liệu, thiết bị di động, cơ cấu đơn vị và Đăng nhập thay cho Quản trị hệ thống.',
      href: '/quan-tri/tai-khoan',
    },
    {
      id: 'data-consent',
      code: 'D8',
      name: 'Bằng chứng đồng ý dữ liệu cá nhân',
      area: 'ADMIN',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Sổ đồng ý chỉ ghi thêm có chuỗi băm SHA-256, giấy xác nhận in/PDF, trang kiểm chứng và xuất Excel theo Luật BVDLCN.',
      href: '/quan-tri/dong-y',
      note: 'Còn chờ pháp chế góp ý tách mục đích và căn cứ xử lý dữ liệu người lao động.',
    },
    {
      id: 'seasons-regions-settings',
      code: 'A9, A9b, K7',
      name: 'Vùng và tỉnh, Tham số hệ thống',
      area: 'ADMIN',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Quản lý 7 vùng canh tác, 34 tỉnh, tỉnh phụ trách của đơn vị và tham số bán kính check-in, tốc độ tối đa, mốc lâu chưa ghé, chu kỳ ghi GPS.',
      href: '/quan-tri/tham-so',
    },
    {
      id: 'seasons',
      code: 'K3',
      name: 'Lịch vụ',
      area: 'ADMIN',
      status: flagStatus('seasons'),
      platform: 'WEB',
      summary:
        'Khai báo các vụ theo vùng, lặp lại mọi năm, để chọn kỳ Vụ trên Dashboard và Báo cáo.',
      href: FEATURES.seasons ? '/quan-tri/lich-vu' : undefined,
      flagKey: 'seasons',
      note: 'Tạm ẩn 02/12/2026: Dashboard, Báo cáo chỉ lọc Từ ngày, Đến ngày (K8) nên không trang nào dùng Lịch vụ.',
    },
    {
      id: 'audit-error-logs',
      code: 'F5, F9',
      name: 'Nhật ký thao tác và ghi lỗi hệ thống tự động',
      area: 'PLATFORM',
      status: 'ACTIVE',
      platform: 'BOTH',
      summary:
        'Ghi AuditLog cho mọi thao tác tạo, sửa, xoá, duyệt; tự động gom lỗi web, worker, API app vào trang Lỗi hệ thống và lưu 90 ngày.',
      href: '/quan-tri/loi-he-thong',
    },
    {
      id: 'fast-catalog-sync',
      code: 'A8',
      name: 'Kết nối FAST: đồng bộ danh mục đại lý từ FAST',
      area: 'INTEGRATION',
      status: 'ACTIVE',
      platform: 'WEB',
      summary:
        'Trang Kết nối mã hoá tài khoản FAST bằng AES-256-GCM, kiểm tra kết nối, đồng bộ định kỳ chiều FAST sang SeedGW và xem lịch sử lỗi.',
      href: '/quan-tri/ket-noi',
      note: 'Đang chờ FAST cấp địa chỉ và tài khoản API môi trường thật để bật.',
    },
    {
      id: 'fast-two-way-sync',
      code: 'R1, S10',
      name: 'Đồng bộ đại lý 2 chiều với FAST (cấp mã DL)',
      area: 'INTEGRATION',
      status: 'IN_PROGRESS',
      platform: 'WEB',
      summary:
        'Đẩy đại lý mới đã duyệt từ SeedGW sang FAST theo dải mã DL và đồng bộ cập nhật thông tin liên hệ.',
      href: '/quan-tri/ket-noi',
      note: 'Phụ thuộc FAST cấp API ghi khách hàng và chốt dải mã DL.',
    },
    {
      id: 'mobile-streamlined',
      code: 'M12, M9a, M9',
      name: 'App tinh gọn 3 tab và phát hành Android, iPhone',
      area: 'MOBILE',
      status: 'IN_PROGRESS',
      platform: 'APP',
      summary:
        'Giao diện 3 tab Hôm nay, Lịch sử, Tôi; check-in ngoại tuyến, đại lý gần tôi, đề xuất đại lý mới, duyệt phiếu và phóng to cỡ chữ hệ thống.',
      note: 'Đã gửi OTA bản tinh gọn 25/11; còn thử trên điện thoại thật, đẩy TestFlight iOS và phát hành chính thức.',
    },
    {
      id: 'server-perf-security',
      code: 'F7, D5, D6, D7',
      name: 'Hạ tầng CDSV2 ra Internet, thử tải API app và kiểm thử chéo',
      area: 'PLATFORM',
      status: 'IN_PROGRESS',
      platform: 'BOTH',
      summary:
        'Máy chủ CDSV2 đã chạy nội bộ và chia bảng GPS theo tháng; còn mở NAT/DNS/SSL công ty, thử tải API app có đăng nhập và thử truy cập chéo bằng tài khoản thật.',
    },
    {
      id: 'debt-fast',
      code: 'S11',
      name: 'Công nợ và hạn mức đại lý từ FAST',
      area: 'INTEGRATION',
      status: flagStatus('debt'),
      platform: 'BOTH',
      summary:
        'Hiển thị công nợ, hạn mức tín dụng ở hồ sơ đại lý, app và mục Cần chú ý khi vượt ngưỡng.',
      flagKey: 'debt',
      hiddenSettings: ['debtWarningPercent', 'fastStockDebtSyncMinutes'],
      note: 'Tạm ẩn theo định hướng tập trung check-in trước, chưa cần công nợ đại lý.',
    },
    {
      id: 'sales-actual-fast',
      code: 'K2',
      name: 'Doanh số Thực bán từ hoá đơn FAST',
      area: 'INTEGRATION',
      status: flagStatus('sales'),
      platform: 'BOTH',
      summary:
        'Lấy hoá đơn bán và hàng trả lại từ FAST quy ra kg, so chỉ tiêu Thực bán trên Dashboard, Báo cáo và Tổng quan điều hành.',
      flagKey: 'sales',
      hiddenSettings: ['fastInvoiceSyncMinutes'],
      note: 'Tạm ẩn theo định hướng tập trung check-in trước, chưa cần Thực bán.',
    },
    {
      id: 'device-approval-mode',
      code: 'A2b',
      name: 'Chế độ bắt duyệt thiết bị di động mới (tắt mặc định)',
      area: 'ADMIN',
      status: 'HIDDEN',
      platform: 'BOTH',
      summary:
        'Mặc định cho phép đăng nhập app ngay trên máy mới không cần duyệt; có thể bật lại yêu cầu duyệt từ máy thứ hai trong trang Tham số.',
      href: '/quan-tri/tham-so',
      note: 'Không ẩn bằng code mà tắt mặc định qua tham số Duyệt máy mới.',
    },
    {
      id: 'osrm-road-distance',
      code: 'R4, V1b',
      name: 'Tính km theo đường đi (OSRM)',
      area: 'PLATFORM',
      status: 'HIDDEN',
      platform: 'BOTH',
      summary:
        'Đã hoàn thành thuật toán tính km bám đường xe máy bằng OSRM; đang để trống OSRM_URL trên máy chủ Windows CDSV2 nên tự chuyển sang km theo GPS.',
      note: 'Chỉ cần đặt OSRM_URL trỏ tới máy Linux chạy OSRM là tự bật lại, không phải sửa code.',
    },
  ] as const;
}

export type FeatureSummaryCounts = {
  total: number;
  active: number;
  hidden: number;
  inProgress: number;
};

export function summarizeSystemFeatures(items: readonly SystemFeatureItem[]): FeatureSummaryCounts {
  let active = 0;
  let hidden = 0;
  let inProgress = 0;
  for (const item of items) {
    if (item.status === 'ACTIVE') active += 1;
    else if (item.status === 'HIDDEN') hidden += 1;
    else inProgress += 1;
  }
  return { total: items.length, active, hidden, inProgress };
}

export type HiddenRuntimeInfo = {
  flags: Array<{ key: FeatureFlagKey; label: string; enabled: boolean }>;
  hiddenPaths: readonly string[];
  hiddenSettings: Array<{ key: string; label: string }>;
};

export function getHiddenRuntimeInfo(): HiddenRuntimeInfo {
  const keys = Object.keys(FEATURES) as FeatureFlagKey[];
  return {
    flags: keys.map((key) => ({
      key,
      label: FEATURE_FLAG_LABEL[key],
      enabled: FEATURES[key],
    })),
    hiddenPaths: HIDDEN_PATHS,
    hiddenSettings: [...HIDDEN_SETTING_KEYS].map((key) => ({
      key,
      label: HIDDEN_SETTING_LABEL[key] ?? key,
    })),
  };
}
