import Link from 'next/link';

// Nút tròn và mũi tên giống BackBar trên app. Mũi tên vẽ bằng nét viền xoay 45 độ vì font thương hiệu không
// có ký tự mũi tên (BRAND.md §2).
const BACK_ARROW_CLASS =
  'inline-flex size-9 flex-none items-center justify-center rounded-full hover:bg-brand-soft focus-visible:bg-brand-soft';

function Chevron() {
  return (
    <span
      aria-hidden
      className="ml-1 size-3 rotate-45 border-b-[2.5px] border-l-[2.5px] border-brand"
    />
  );
}

type BackArrowLinkProps = {
  href: string;
  /** Đọc cho trình đọc màn hình và hiện khi di chuột, ví dụ "Về Hub". */
  label?: string;
  className?: string;
};

/** Mũi tên quay lại dạng liên kết, dùng ở thanh đầu trang. */
export function BackArrowLink({ href, label = 'Quay lại', className = '' }: BackArrowLinkProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`${BACK_ARROW_CLASS} ${className}`}
    >
      <Chevron />
    </Link>
  );
}

type BackArrowButtonProps = {
  onClick: () => void;
  label?: string;
  className?: string;
};

/** Mũi tên quay lại dạng nút, dùng khi quay về bước trước trong cùng một khung (không đổi trang). */
export function BackArrowButton({
  onClick,
  label = 'Quay lại',
  className = '',
}: BackArrowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`${BACK_ARROW_CLASS} ${className}`}
    >
      <Chevron />
    </button>
  );
}
