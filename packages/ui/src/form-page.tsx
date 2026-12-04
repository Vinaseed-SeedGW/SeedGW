import type { ReactNode } from 'react';

type FormPageProps = {
  title: string;
  children: ReactNode;
};

// Nút quay lại nằm ở thanh trên cùng (HeaderBackButton) nên trang form không thêm liên kết về danh sách.
export function FormPage({ title, children }: FormPageProps) {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-brand">{title}</h1>
      <div className="mt-4">{children}</div>
    </div>
  );
}
