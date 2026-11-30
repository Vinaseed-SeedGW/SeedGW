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
