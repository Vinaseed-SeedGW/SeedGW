import type { ReactNode } from 'react';

type FormPageProps = {
  title: string;
  children: ReactNode;
};

// Nút quay lại nằm ở thanh trên cùng (HeaderBackButton) nên trang form không thêm liên kết về danh sách.
export function FormPage({ title, children }: FormPageProps) {
  return (
    <div className="tech-reveal max-w-2xl">
      <div className="relative pl-3.5">
        <span
          aria-hidden
          className="absolute top-1 bottom-1 left-0 w-1 rounded-full bg-gradient-to-b from-brand via-tech-emerald to-tech-mint"
        />
        <h1 className="tech-title-gradient text-2xl font-bold tracking-tight">{title}</h1>
      </div>
      <div className="tech-panel mt-5 rounded-2xl p-5 sm:p-6">{children}</div>
    </div>
  );
}
