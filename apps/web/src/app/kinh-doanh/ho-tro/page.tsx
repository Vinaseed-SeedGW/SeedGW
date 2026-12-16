import type { Metadata } from 'next';
import Link from 'next/link';
import { supportButtonMode } from '@seedgw/contracts/access';
import { PageHeader } from '@seedgw/ui/page-header';
import { BugReportHome } from '@/features/support/components/bug-report';
import { SupportContactCards } from '@/features/support/components/support-contacts';
import { requirePermission } from '@/server/auth/can';
import { getSupportContacts } from '@/server/queries/settings';

export const metadata: Metadata = { title: 'Hỗ trợ' };

export default async function SupportPage() {
  const user = await requirePermission('support.request.create');
  const mode = supportButtonMode(user.permissions, user.dataScope);
  const contacts = await getSupportContacts();

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Hỗ trợ</PageHeader.Title>
          <PageHeader.Description>
            Cần gấp thì nhắn Zalo hoặc gọi điện. Phần mềm chạy sai, không lưu được, không mở được
            trang thì gửi yêu cầu bên dưới để có mã phiếu và theo dõi trả lời.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <section data-guide="support-contacts" aria-labelledby="support-contacts" className="mt-5">
        <h2 id="support-contacts" className="mb-3 text-lg font-bold text-brand">
          Liên hệ hỗ trợ
        </h2>
        <SupportContactCards contacts={contacts} />
      </section>
      <div data-guide="support-form" className="mt-6">
        {/* Quản trị hệ thống nhận yêu cầu, không gửi cho chính mình. */}
        {mode === 'SYSTEM_HANDLER' ? (
          <p className="tech-panel rounded-2xl px-5 py-4">
            Yêu cầu của mọi người nằm ở{' '}
            <Link href="/quan-tri/ho-tro" className="font-bold text-brand hover:underline">
              Hộp hỗ trợ
            </Link>
            .
          </p>
        ) : (
          <BugReportHome
            recipient={mode === 'UNIT_HANDLER' ? 'Quản trị hệ thống' : 'Quản trị đơn vị của bạn'}
          />
        )}
      </div>
    </>
  );
}
