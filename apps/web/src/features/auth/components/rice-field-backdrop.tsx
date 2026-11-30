/** Nền ảnh tĩnh cánh đồng lúa 16:9 tràn toàn màn hình cho trang Đăng nhập. */
export function RiceFieldBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <img
        src="/brand/seedgw-rice-field-bg.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="rice-field-scrim absolute inset-0" />
    </div>
  );
}
