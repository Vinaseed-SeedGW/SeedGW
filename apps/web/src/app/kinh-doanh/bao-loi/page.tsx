import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { supportButtonMode } from '@seedgw/contracts/access';
import { PageHeader } from '@seedgw/ui/page-header';
import { BugReportHome } from '@/features/support/components/bug-report';
import { requirePermission } from '@/server/auth/can';
import { getSupportZaloLink } from '@/server/queries/settings';

export const metadata: Metadata = { title: 'Báo lỗi' };

export default async function BugReportPage() {
  const user = await requirePermission('support.request.create');
  const mode = supportButtonMode(user.permissions, user.dataScope);
  // Quản trị hệ thống nhận báo lỗi, không gửi cho chính mình.
  if (mode === 'SYSTEM_HANDLER') redirect('/quan-tri/ho-tro');
  const zaloLink = await getSupportZaloLink();

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Báo lỗi</PageHeader.Title>
          <PageHeader.Description>
            Phần mềm chạy sai, không lưu được, không mở được trang: báo ở đây để có mã phiếu và theo
            dõi trả lời.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <div className="mt-4">
        <BugReportHome
          recipient={mode === 'UNIT_HANDLER' ? 'Quản trị hệ thống' : 'Quản trị đơn vị của bạn'}
          zaloLink={zaloLink}
        />
      </div>
    </>
  );
}
