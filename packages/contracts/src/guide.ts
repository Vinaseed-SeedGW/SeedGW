import { z } from 'zod';
import { MAP_PATH, PROFILE_PATH, SUMMARY_PATH, SUPPORT_PATH } from './landing';

export const guideAudience = z.enum(['all', 'team', 'personal', 'admin']);
export type GuideAudience = z.infer<typeof guideAudience>;

export const webGuideTourId = z.enum([
  'web-check-in',
  'web-summary',
  'web-map',
  'web-support',
  'web-profile',
  'web-admin',
]);
export type WebGuideTourId = z.infer<typeof webGuideTourId>;

export const guidePlacement = z.enum(['auto', 'top', 'bottom', 'left', 'right']);
export type GuidePlacement = z.infer<typeof guidePlacement>;

export const webGuideStep = z.object({
  id: z.string().min(1),
  /** Giá trị thuộc tính data-guide trên phần tử cần nổi bật; null thì hiện thẻ giữa màn hình. */
  target: z.string().min(1).nullable(),
  title: z.string().min(1),
  description: z.string().min(1),
  tip: z.string().min(1).optional(),
  placement: guidePlacement.default('auto'),
  audience: guideAudience.default('all'),
});
export type WebGuideStep = z.infer<typeof webGuideStep>;

export type WebGuideTour = {
  id: WebGuideTourId;
  title: string;
  path: string;
  description: string;
  audience: GuideAudience;
  steps: readonly WebGuideStep[];
};

export type GuideRoleContext = {
  /** Quản lý, Quản trị đơn vị, Quản trị hệ thống (có quyền sales.dashboard.read). */
  isTeamViewer: boolean;
  /** Có ít nhất một trang trong khu Quản trị hệ thống. */
  hasAdminAccess: boolean;
};

export const WEB_GUIDE_TOURS: Record<WebGuideTourId, WebGuideTour> = {
  'web-check-in': {
    id: 'web-check-in',
    title: 'Trang Check-in',
    path: '/kinh-doanh/check-in',
    description: 'Tra cứu lượt check-in, xem ảnh, lọc theo ngày và xuất Excel.',
    audience: 'all',
    steps: [
      {
        id: 'check-in-welcome',
        target: 'top-nav',
        title: 'Chào mừng bạn đến với SeedGW',
        description:
          'Thanh menu xanh trên cùng gồm 4 mục chính: Check-in (danh sách lượt ghé thăm), Bản đồ (hành trình trong ngày), Tổng hợp (biểu đồ và số liệu) và Hỗ trợ.',
        tip: 'Bạn có thể mở lại hướng dẫn bất cứ lúc nào bằng nút Hướng dẫn ở góc phải thanh trên cùng.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'check-in-kpis',
        target: 'check-in-kpis',
        title: 'Chỉ số tóm tắt nhanh',
        description:
          'Ba thẻ này cộng dồn ngay tổng lượt check-in, tổng km theo đường đi và km theo GPS theo đúng khoảng ngày và bộ lọc bạn đang chọn.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'check-in-toolbar',
        target: 'check-in-toolbar',
        title: 'Tìm kiếm, lọc ngày và Xuất Excel',
        description:
          'Gõ tên hoặc mã nhân viên để tìm nhanh, chọn Từ ngày và Đến ngày, lọc riêng các dòng có cờ nghi vấn, hoặc bấm Xuất Excel để tải báo cáo chi tiết.',
        tip: 'Mọi bộ lọc đều lưu trên đường dẫn trình duyệt, bạn có thể sao chép link gửi cho đồng nghiệp.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'check-in-table',
        target: 'check-in-table',
        title: 'Xem hành trình và ảnh chụp thực tế',
        description:
          'Tại từng dòng check-in: bấm Xem hành trình ở cột Thời gian để mở đúng ngày đó trên Bản đồ, bấm Xem trên bản đồ để mở Google Maps, hoặc bấm Xem ảnh để kiểm tra ảnh có in giờ và địa chỉ.',
        tip: 'Check-in chỉ thực hiện trên app điện thoại SeedGW. Web dùng để theo dõi, kiểm tra và tổng hợp.',
        placement: 'top',
        audience: 'all',
      },
      {
        id: 'check-in-user-menu',
        target: 'user-menu',
        title: 'Tài khoản, Quản trị và Đổi mật khẩu',
        description:
          'Bấm vào tên của bạn ở góc phải để mở Hồ sơ của tôi, Đổi mật khẩu, xem đồng ý chia sẻ vị trí hoặc vào khu Quản trị hệ thống (nếu tài khoản được cấp quyền).',
        placement: 'bottom',
        audience: 'all',
      },
    ],
  },
  'web-summary': {
    id: 'web-summary',
    title: 'Trang Tổng hợp',
    path: SUMMARY_PATH,
    description: 'Theo dõi KPI, tỷ lệ đi thị trường, biểu đồ khung giờ, bản đồ phủ và xếp hạng.',
    audience: 'all',
    steps: [
      {
        id: 'summary-filters-team',
        target: 'summary-filters',
        title: 'Bộ lọc kỳ báo cáo và phạm vi',
        description:
          'Chọn Từ ngày, Đến ngày (tối đa 366 ngày một lần), lọc theo Đơn vị hoặc chọn riêng một Nhân viên để xem số liệu sâu hơn.',
        tip: 'Đổi bộ lọc xong, bạn có thể sao chép đường dẫn để chia sẻ đúng góc nhìn này.',
        placement: 'bottom',
        audience: 'team',
      },
      {
        id: 'summary-filters-personal',
        target: 'summary-filters',
        title: 'Chọn nhanh kỳ xem số liệu của bạn',
        description:
          'Bấm nhanh Hôm nay, 7 ngày qua, Tháng này hoặc tự nhập Từ ngày và Đến ngày để xem lại kết quả đi thị trường của bản thân.',
        placement: 'bottom',
        audience: 'personal',
      },
      {
        id: 'summary-live',
        target: 'summary-live',
        title: 'Cập nhật tự động theo thời gian thực',
        description:
          'Khi kỳ đang xem có bao gồm ngày hôm nay, hệ thống hiển thị mốc cập nhật gần nhất và tự làm mới số liệu định kỳ.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'summary-kpis-team',
        target: 'summary-kpis',
        title: 'Bốn chỉ số tổng quan so với kỳ trước',
        description:
          'Theo dõi nhanh Lượt check-in, số Nhân viên đã check-in trên tổng quân số, Km theo đường đi và Lượt có cờ nghi vấn. Mỗi thẻ đều tính sẵn phần trăm tăng giảm so với kỳ liền trước.',
        placement: 'bottom',
        audience: 'team',
      },
      {
        id: 'summary-kpis-personal',
        target: 'summary-kpis',
        title: 'Bốn chỉ số cá nhân của bạn',
        description:
          'Gồm tổng Lượt check-in, Số ngày đi thị trường, Km theo đường đi và Lượt có cờ nghi vấn (kèm so sánh với kỳ trước để bạn tự đối chiếu).',
        placement: 'bottom',
        audience: 'personal',
      },
      {
        id: 'summary-today',
        target: 'summary-today',
        title: 'Hôm nay ai đã đi thị trường',
        description:
          'Khối này giúp Quản lý nắm ngay tỷ lệ nhân sự đã check-in hôm nay và danh sách nhân viên chưa có lượt check-in nào trong ngày.',
        placement: 'right',
        audience: 'team',
      },
      {
        id: 'summary-trend',
        target: 'summary-trend',
        title: 'Xu hướng check-in theo thời gian',
        description:
          'Biểu đồ cột cho thấy ngày hoặc tuần nào đi thị trường đều, ngày nào giảm mạnh. Di chuột vào từng cột để xem chi tiết số lượt.',
        placement: 'top',
        audience: 'all',
      },
      {
        id: 'summary-units',
        target: 'summary-units',
        title: 'So sánh tỷ lệ theo đơn vị',
        description:
          'So sánh phần trăm nhân viên có check-in giữa các đơn vị thuộc phạm vi bạn phụ trách để kịp thời đôn đốc.',
        placement: 'top',
        audience: 'team',
      },
      {
        id: 'summary-heatmap',
        target: 'summary-heatmap',
        title: 'Khung giờ check-in phổ biến',
        description:
          'Ô càng đậm là khung giờ có càng nhiều lượt check-in. Dùng để đánh giá nhịp làm việc sáng, chiều theo các ngày trong tuần.',
        placement: 'top',
        audience: 'all',
      },
      {
        id: 'summary-flags',
        target: 'summary-flags',
        title: 'Phân loại cờ nghi vấn',
        description:
          'Thống kê các lượt bị gắn cờ (xa điểm check-in, tốc độ bất thường, thiết bị giả lập vị trí...). Bấm vào từng loại cờ để mở thẳng danh sách chi tiết cần kiểm tra.',
        placement: 'left',
        audience: 'all',
      },
      {
        id: 'summary-map',
        target: 'summary-map',
        title: 'Bản đồ độ phủ thị trường',
        description:
          'Hiển thị các khu vực có lượt check-in trong kỳ. Vòng tròn càng lớn thể hiện số lượt ghé thăm tại khu vực đó càng nhiều.',
        placement: 'top',
        audience: 'all',
      },
      {
        id: 'summary-ranking',
        target: 'summary-ranking',
        title: 'Xếp hạng nhân viên và Xuất Excel',
        description:
          'Xem ai đi thị trường tích cực nhất, số ngày đi, tổng km và số lượt có cờ. Bấm Xuất Excel để tải đủ toàn bộ danh sách nhân viên (không giới hạn 20 dòng đầu).',
        placement: 'top',
        audience: 'team',
      },
    ],
  },
  'web-map': {
    id: 'web-map',
    title: 'Trang Bản đồ hành trình',
    path: MAP_PATH,
    description: 'Xem tuyến di chuyển trong ngày, thứ tự điểm check-in và tổng km thực tế.',
    audience: 'all',
    steps: [
      {
        id: 'map-filters',
        target: 'map-filters',
        title: 'Chọn nhân viên và ngày xem hành trình',
        description:
          'Chọn Đơn vị (nếu có nhiều đơn vị), chọn Nhân viên và Ngày muốn kiểm tra. Khi ngày đó có check-in, nút Xuất Excel ngày này sẽ hiện ở bên phải.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'map-summary',
        target: 'map-summary',
        title: 'Tóm tắt quãng đường trong ngày',
        description:
          'Xem nhanh số lượt check-in, km theo đường đi, km theo GPS giữa các lượt, khung giờ ghi hành trình và số đoạn đứt sóng GPS (nếu có).',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'map-canvas',
        target: 'map-canvas',
        title: 'Bản đồ tuyến đi thực tế',
        description:
          'Tuyến đường GPS và các ghim check-in được đánh số theo thứ tự 1, 2, 3 trong ngày. Bấm trực tiếp lên ghim để xem chi tiết điểm và mở ảnh chụp.',
        tip: 'Vết GPS chi tiết được lưu 45 ngày, còn các điểm check-in và số km được giữ 18 tháng.',
        placement: 'right',
        audience: 'all',
      },
      {
        id: 'map-timeline',
        target: 'map-timeline',
        title: 'Danh sách lộ trình theo thứ tự',
        description:
          'Bấm vào bất kỳ điểm nào trong danh sách Lộ trình check-in để bản đồ tự phóng tới đúng vị trí đó và xem khoảng cách từng chặng.',
        placement: 'left',
        audience: 'all',
      },
    ],
  },
  'web-support': {
    id: 'web-support',
    title: 'Trang Hỗ trợ',
    path: SUPPORT_PATH,
    description: 'Liên hệ nhanh bộ phận hỗ trợ hoặc gửi phiếu báo lỗi để theo dõi xử lý.',
    audience: 'all',
    steps: [
      {
        id: 'support-contacts',
        target: 'support-contacts',
        title: 'Kênh liên hệ nhanh khi cần gấp',
        description:
          'Khi gặp sự cố cần hỗ trợ ngay tại thị trường, bạn có thể bấm trực tiếp để nhắn Zalo, gọi điện thoại hoặc gửi email cho đầu mối phụ trách.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'support-form',
        target: 'support-form',
        title: 'Gửi phiếu yêu cầu và theo dõi trả lời',
        description:
          'Mô tả ngắn gọn lỗi gặp phải (kèm ảnh chụp màn hình nếu có) rồi bấm Gửi. Hệ thống cấp mã phiếu để bạn theo dõi tiến độ xử lý và trao đổi ngay trên SeedGW.',
        placement: 'top',
        audience: 'all',
      },
    ],
  },
  'web-profile': {
    id: 'web-profile',
    title: 'Trang Hồ sơ của tôi',
    path: PROFILE_PATH,
    description: 'Kiểm tra thông tin nhân sự, vai trò, người quản lý và đổi mật khẩu.',
    audience: 'all',
    steps: [
      {
        id: 'profile-hero',
        target: 'profile-hero',
        title: 'Thông tin tài khoản và vai trò',
        description:
          'Kiểm tra lại họ tên, mã nhân viên, đơn vị công tác, người quản lý và phạm vi dữ liệu của bạn. Nếu có sai sót, hãy gửi yêu cầu ở trang Hỗ trợ để quản trị cập nhật.',
        placement: 'bottom',
        audience: 'all',
      },
      {
        id: 'profile-actions',
        target: 'profile-actions',
        title: 'Đổi mật khẩu và xem Đồng ý chia sẻ vị trí',
        description:
          'Bấm Đổi mật khẩu để bảo mật tài khoản định kỳ, hoặc bấm Đồng ý của tôi để xem lại biên bản xác nhận chia sẻ vị trí trên app.',
        placement: 'top',
        audience: 'all',
      },
    ],
  },
  'web-admin': {
    id: 'web-admin',
    title: 'Khu Quản trị hệ thống',
    path: '/quan-tri',
    description: 'Quản lý tài khoản, cơ cấu tổ chức, duyệt điểm check-in mới và xử lý hộp hỗ trợ.',
    audience: 'admin',
    steps: [
      {
        id: 'admin-subbar',
        target: 'admin-subbar',
        title: 'Thanh nhóm chức năng Quản trị',
        description:
          'Các chức năng quản trị được gom theo nhóm: Người dùng (Tài khoản, Cơ cấu tổ chức, Đồng ý dữ liệu), Điểm check-in (Danh sách, Điểm mới, Duyệt toạ độ, Điểm trùng), Cấu hình và Hệ thống (Hộp hỗ trợ, Nhật ký).',
        tip: 'Chỉ những mục bạn được cấp quyền mới xuất hiện trên thanh này.',
        placement: 'bottom',
        audience: 'admin',
      },
      {
        id: 'admin-guide-btn',
        target: 'guide-trigger',
        title: 'Mở lại hướng dẫn bất cứ lúc nào',
        description:
          'Bất kỳ lúc nào cần ôn lại thao tác hoặc xem video hướng dẫn đầy đủ, hãy bấm nút Hướng dẫn ở góc phải thanh trên cùng.',
        placement: 'bottom',
        audience: 'admin',
      },
    ],
  },
};

export type MobileGuideTab = 'today' | 'history' | 'me';

export type MobileGuideStep = {
  id: string;
  tab: MobileGuideTab;
  badge: string;
  title: string;
  description: string;
  tip: string;
};

/** Hướng dẫn tương tác từng bước trên app điện thoại SeedGW (hiện tự động lần đầu và xem lại trong tab Tôi). */
export const MOBILE_GUIDE_STEPS: readonly MobileGuideStep[] = [
  {
    id: 'mobile-welcome',
    tab: 'today',
    badge: 'Tab Hôm nay',
    title: 'Bắt đầu ngày đi thị trường',
    description:
      'Màn hình Hôm nay cho biết trạng thái ghi hành trình GPS, số lượt check-in và số km bạn đã đi trong ngày.',
    tip: 'Lượt check-in đầu tiên trong ngày sẽ tự động bật ghi hành trình. Bạn không cần mở tay trước.',
  },
  {
    id: 'mobile-camera',
    tab: 'today',
    badge: 'Check-in nhanh',
    title: 'Chụp ảnh check-in tại điểm',
    description:
      'Bấm Chụp ảnh check-in để mở máy ảnh. Ảnh chụp sẽ tự động in ngày giờ, toạ độ và địa chỉ thực tế rồi cho phép chọn điểm check-in và ghi chú.',
    tip: 'Nếu điểm chưa có trong danh mục, chọn Điểm khác và bật mục đề xuất điểm mới để quản trị duyệt.',
  },
  {
    id: 'mobile-nearby',
    tab: 'today',
    badge: 'Điểm gần tôi',
    title: 'Chọn điểm quanh vị trí đang đứng',
    description:
      'Bấm Điểm gần tôi hoặc thẻ Điểm gần nhất chưa ghé hôm nay để xem các điểm quanh bạn, gần nhất hiện lên đầu. Bấm vào một điểm để mở máy ảnh với điểm đó đã chọn sẵn.',
    tip: 'Khi tìm điểm theo tên, gõ ít nhất 3 ký tự để hệ thống lọc nhanh trong tỉnh bạn đang đứng.',
  },
  {
    id: 'mobile-sync',
    tab: 'today',
    badge: 'Đồng bộ và Kết thúc',
    title: 'Gửi dữ liệu và Kết thúc ngày',
    description:
      'Mất mạng 4G vẫn check-in bình thường, ảnh và GPS sẽ lưu tạm trên máy và tự gửi khi có mạng. Cuối ngày, bấm Kết thúc ngày và kiểm tra mục Gửi lên máy chủ báo Đã gửi hết.',
    tip: 'Không vuốt tắt hoàn toàn app trong lúc đang ghi hành trình để tránh đứt vết GPS.',
  },
  {
    id: 'mobile-history',
    tab: 'history',
    badge: 'Tab Lịch sử',
    title: 'Tra cứu lại các lượt đã check-in',
    description:
      'Tab Lịch sử lưu toàn bộ lượt check-in của bạn trong 18 tháng, chia theo tháng và từng ngày kèm số km từng chặng và ảnh chụp (giữ 45 ngày).',
    tip: 'Kéo xuống để tải mới danh sách, bấm Tháng trước hoặc Tháng sau để xem các tháng khác.',
  },
  {
    id: 'mobile-me',
    tab: 'me',
    badge: 'Tab Tôi',
    title: 'Quyền vị trí, Hỗ trợ và Xem lại hướng dẫn',
    description:
      'Kiểm tra mục Quyền vị trí luôn ở trạng thái Luôn cho phép để app ghi hành trình khi tắt màn hình. Khi gặp lỗi, vào mục Hỗ trợ để gửi phiếu ngay cả khi mất mạng.',
    tip: 'Bạn có thể bấm Hướng dẫn sử dụng ở tab Tôi để xem lại các bước này bất cứ lúc nào.',
  },
];

export function resolveWebTourForPath(pathname: string): WebGuideTourId | null {
  if (pathname === '/kinh-doanh/check-in') return 'web-check-in';
  if (pathname === SUMMARY_PATH) return 'web-summary';
  if (pathname === MAP_PATH) return 'web-map';
  if (pathname === SUPPORT_PATH) return 'web-support';
  if (pathname === PROFILE_PATH) return 'web-profile';
  if (pathname === '/quan-tri' || pathname.startsWith('/quan-tri/')) return 'web-admin';
  return null;
}

export function isAudienceAllowed(audience: GuideAudience, context: GuideRoleContext): boolean {
  switch (audience) {
    case 'all':
      return true;
    case 'team':
      return context.isTeamViewer;
    case 'personal':
      return !context.isTeamViewer;
    case 'admin':
      return context.hasAdminAccess;
  }
}

export function getWebTourSteps(
  tourId: WebGuideTourId,
  context: GuideRoleContext,
): readonly WebGuideStep[] {
  const tour = WEB_GUIDE_TOURS[tourId];
  return tour.steps.filter((step) => isAudienceAllowed(step.audience, context));
}

export function listAvailableWebTours(context: GuideRoleContext): readonly WebGuideTour[] {
  return Object.values(WEB_GUIDE_TOURS).filter((tour) => isAudienceAllowed(tour.audience, context));
}

/**
 * Mã hướng dẫn lưu ở bảng guide_views. Mỗi tài khoản chỉ tự hiện một lần cho mỗi mã và được ghi nhận ngay
 * lúc hiện (không đợi bấm Xong), nên tải lại trang, đổi máy, xoá bộ nhớ trình duyệt hay cài lại app cũng
 * không hiện lại. Sau đó chỉ xem được khi người dùng tự bấm Hướng dẫn.
 */
export const MOBILE_GUIDE_ID = 'mobile-app';
export const guideId = z.enum([...webGuideTourId.options, MOBILE_GUIDE_ID]);
export type GuideId = z.infer<typeof guideId>;

export const markGuideSeenInput = z.object({ guideId });
export type MarkGuideSeenInput = z.infer<typeof markGuideSeenInput>;

const storedGuideState = z.object({
  version: z.number().int(),
  seen: z.array(z.string()),
});

/** Khoá localStorage bản 11/12, giờ chỉ là bản sao dự phòng của danh sách trên máy chủ. */
export function legacyGuideStorageKey(employeeCode: string): string {
  return `seedgw:guide:v1:${employeeCode.trim().toLowerCase()}`;
}

/** Đọc danh sách tour đã xem từ localStorage, chỉ giữ mã hợp lệ, không phụ thuộc số phiên bản. */
export function parseSeenTours(raw: string | null): ReadonlySet<GuideId> {
  if (!raw) return new Set();
  try {
    const parsed = storedGuideState.safeParse(JSON.parse(raw));
    if (!parsed.success) return new Set();
    return new Set(
      parsed.data.seen.flatMap((value) => {
        const id = guideId.safeParse(value);
        return id.success ? [id.data] : [];
      }),
    );
  } catch {
    return new Set();
  }
}

export function serializeSeenTours(seen: ReadonlySet<string>): string {
  return JSON.stringify({ version: 1, seen: [...seen].sort() });
}

export type GuideVideoChapter = {
  id: string;
  startSec: number;
  durationSec: number;
  label: string;
  title: string;
  summary: string;
};

/** Mục lục 8 phần của Video HDSD SeedGW, đồng bộ mốc thời gian với scripts/tao-video-hdsd.mjs. */
export const GUIDE_VIDEO_CHAPTERS: readonly GuideVideoChapter[] = [
  {
    id: 'intro',
    startSec: 0,
    durationSec: 10,
    label: '1. Giới thiệu và Đăng nhập',
    title: 'Đăng nhập SeedGW và xác nhận quyền vị trí',
    summary: 'Đăng nhập bằng mã nhân viên, đổi mật khẩu lần đầu và xác nhận Đồng ý chia sẻ vị trí.',
  },
  {
    id: 'mobile-checkin',
    startSec: 10,
    durationSec: 13,
    label: '2. App: Chụp ảnh Check-in',
    title: 'Chụp ảnh check-in tại điểm trên app điện thoại',
    summary:
      'Chụp ảnh in sẵn giờ, toạ độ, địa chỉ từ tab Hôm nay hoặc Điểm gần tôi, tự bật ghi GPS.',
  },
  {
    id: 'mobile-sync',
    startSec: 23,
    durationSec: 11,
    label: '3. App: Đồng bộ và Kết thúc ngày',
    title: 'Làm việc khi mất mạng, đồng bộ và Kết thúc ngày',
    summary: 'Check-in khi mất 4G, không vuốt tắt app, bấm Kết thúc ngày và kiểm tra Đã gửi hết.',
  },
  {
    id: 'mobile-history-me',
    startSec: 34,
    durationSec: 11,
    label: '4. App: Lịch sử và Tab Tôi',
    title: 'Tra cứu Lịch sử 18 tháng và cài đặt ở tab Tôi',
    summary: 'Xem lại lịch sử theo tháng/ngày, giữ quyền vị trí Luôn cho phép và gửi Hỗ trợ.',
  },
  {
    id: 'web-checkin',
    startSec: 45,
    durationSec: 12,
    label: '5. Web: Danh sách Check-in',
    title: 'Theo dõi Check-in, lọc ngày, xem ảnh và Xuất Excel',
    summary: 'Xem 3 chỉ số nhanh, tìm nhân viên, lọc ngày, lọc cờ nghi vấn, xem ảnh và Xuất Excel.',
  },
  {
    id: 'web-map',
    startSec: 57,
    durationSec: 11,
    label: '6. Web: Bản đồ hành trình',
    title: 'Kiểm tra tuyến di chuyển thực tế theo ngày trên Bản đồ',
    summary: 'Chọn đơn vị, nhân viên, ngày để xem tuyến GPS, lộ trình 1, 2, 3 và xuất Excel ngày.',
  },
  {
    id: 'web-summary',
    startSec: 68,
    durationSec: 13,
    label: '7. Web: Trang Tổng hợp',
    title: 'Đọc KPI, tỷ lệ Hôm nay, biểu đồ và Xếp hạng ở Tổng hợp',
    summary:
      'Lọc kỳ tối đa 366 ngày, xem KPI so kỳ trước, Hôm nay, khung giờ, bản đồ phủ và Xếp hạng.',
  },
  {
    id: 'web-support-guide',
    startSec: 81,
    durationSec: 11,
    label: '8. Hỗ trợ, Quản trị và Hướng dẫn',
    title: 'Hỗ trợ nhanh, Hồ sơ, Quản trị và Hướng dẫn từng bước',
    summary:
      'Liên hệ Zalo/SĐT/Email, gửi phiếu hỗ trợ và bấm nút Hướng dẫn để xem lại tour bất cứ lúc nào.',
  },
];
