export const DEPARTMENTS = [
  {
    slug: 'kinh-doanh',
    name: 'Kinh doanh',
    description: 'Check-in, báo cáo, dashboard',
  },
  {
    slug: 'quan-tri',
    name: 'Quản trị',
    description: 'Báo lỗi, tài khoản, cơ cấu tổ chức, danh mục, tham số',
  },
] as const;

export type DepartmentSlug = (typeof DEPARTMENTS)[number]['slug'];
