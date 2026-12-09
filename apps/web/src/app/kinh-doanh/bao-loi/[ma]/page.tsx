import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isSupportCode } from '@seedgw/contracts/support';
import { PageHeader } from '@seedgw/ui/page-header';
import { BugReportDetail } from '@/features/support/components/bug-report';
import { requirePermission } from '@/server/auth/can';

type Props = { params: Promise<{ ma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ma } = await params;
  return { title: `Báo lỗi ${decodeURIComponent(ma)}` };
}

export default async function BugReportDetailPage({ params }: Props) {
  await requirePermission('support.request.create');
  const code = decodeURIComponent((await params).ma);
  if (!isSupportCode(code)) notFound();

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Phiếu {code}</PageHeader.Title>
          <PageHeader.Description>
            <Link href="/kinh-doanh/bao-loi" className="font-bold text-brand hover:underline">
              Lỗi tôi đã báo
            </Link>
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <div className="mt-4">
        <BugReportDetail code={code} />
      </div>
    </>
  );
}
