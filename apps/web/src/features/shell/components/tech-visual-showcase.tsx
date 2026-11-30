import { Activity, MapPin, ShieldCheck } from 'lucide-react';

/**
 * Kết hợp hình ảnh tĩnh 3D (seedgw-tech-hero.jpg) với lớp hiệu ứng động nhẹ (nhịp GPS,
 * đường truyền dữ liệu SVG và thẻ trạng thái nổi) cho trang Đăng nhập.
 */
export function TechVisualLogin() {
  return (
    <div className="relative my-6 hidden md:block" aria-hidden>
      <div className="relative overflow-hidden rounded-xl border border-primary-foreground/15 bg-brand-hover/60 shadow-lg">
        <img
          src="/brand/seedgw-tech-hero.jpg"
          alt=""
          className="block aspect-video w-full object-cover opacity-95"
        />
        <svg
          viewBox="0 0 640 360"
          className="pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
        >
          <path
            d="M150 225 C 235 160, 310 130, 410 170"
            stroke="var(--vs-white)"
            strokeOpacity="0.55"
            strokeWidth="2"
            className="tech-dash-flow"
          />
          <circle
            cx="335"
            cy="118"
            r="16"
            stroke="var(--warning)"
            strokeWidth="2"
            className="tech-pulse-ring"
          />
          <circle
            cx="408"
            cy="170"
            r="14"
            stroke="var(--vs-white)"
            strokeWidth="2"
            className="tech-pulse-ring"
          />
        </svg>

        <div className="tech-glass-pill tech-float absolute top-3.5 left-3.5 flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-primary-foreground">
          <span className="tech-live-dot-gold flex-none" />
          <MapPin size={14} aria-hidden />
          <span className="font-bold">Check-in GPS tức thì</span>
        </div>

        <div className="tech-glass-pill tech-float-slow absolute right-3.5 bottom-3.5 flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-primary-foreground">
          <Activity size={14} aria-hidden />
          <span className="font-bold">15.800+ đại lý số hoá</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs text-primary-foreground/90">
        <span className="tech-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1">
          <MapPin size={13} aria-hidden />
          Bản đồ hành trình
        </span>
        <span className="tech-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1">
          <Activity size={13} aria-hidden />
          Dashboard thời gian thực
        </span>
        <span className="tech-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1">
          <ShieldCheck size={13} aria-hidden />
          Phân quyền theo đơn vị
        </span>
      </div>
    </div>
  );
}

/** Hình ảnh công nghệ tĩnh kết hợp lớp tín hiệu động gọn cho khung chào mừng của Hub. */
export function TechVisualHub() {
  return (
    <div className="relative hidden w-full max-w-92 flex-none lg:block" aria-hidden>
      <div className="relative overflow-hidden rounded-xl border border-primary-foreground/20 bg-brand-hover/50 shadow-md">
        <img
          src="/brand/seedgw-tech-hero.jpg"
          alt=""
          className="block aspect-video w-full object-cover"
        />
        <svg
          viewBox="0 0 640 360"
          className="pointer-events-none absolute inset-0 h-full w-full"
          fill="none"
        >
          <path
            d="M165 220 C 255 155, 330 135, 420 175"
            stroke="var(--vs-white)"
            strokeOpacity="0.6"
            strokeWidth="2.2"
            className="tech-dash-flow"
          />
          <circle
            cx="335"
            cy="118"
            r="16"
            stroke="var(--warning)"
            strokeWidth="2"
            className="tech-pulse-ring"
          />
        </svg>
        <div className="tech-glass-pill tech-float absolute right-3 bottom-2.5 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold text-primary-foreground">
          <span className="tech-live-dot-gold flex-none" />
          <span>Kết nối thị trường trực tuyến</span>
        </div>
      </div>
    </div>
  );
}
