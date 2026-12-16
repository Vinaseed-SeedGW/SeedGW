/** Nền ảnh cánh đồng lúa kết hợp lớp aurora công nghệ sinh học và lưới radar cho trang Đăng nhập. */
export function RiceFieldBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <img
        src="/brand/seedgw-rice-field-bg.jpg"
        alt=""
        className="absolute inset-0 h-full w-full scale-105 object-cover object-center"
      />
      <div className="rice-field-scrim absolute inset-0" />
      <div className="tech-hero-grid absolute inset-0 opacity-60" />
      <div className="tech-orb-1 absolute -top-24 -left-24 size-96 rounded-full blur-3xl" />
      <div className="tech-orb-2 absolute right-0 -bottom-24 size-96 rounded-full blur-3xl" />
      <div className="tech-orb-3 absolute top-1/3 left-1/2 size-80 -translate-x-1/2 rounded-full blur-3xl" />
    </div>
  );
}
