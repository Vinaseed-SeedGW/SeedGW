import type { Metadata } from 'next';
import { PointImportWizard } from '@/features/dealers/components/point-import-wizard';
import { requirePermission } from '@/server/auth/can';

export const metadata: Metadata = { title: 'Nhập điểm check-in từ Excel' };

export default async function PointImportPage() {
  await requirePermission('admin.dealer.manage');
  return (
    <>
      <h1 className="text-2xl font-bold text-brand">Nhập điểm check-in từ Excel</h1>
      <PointImportWizard />
    </>
  );
}
