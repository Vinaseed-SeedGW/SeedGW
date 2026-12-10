import { redirect } from 'next/navigation';
import { SUPPORT_PATH } from '@seedgw/contracts/landing';

type Props = { params: Promise<{ ma: string }> };

export default async function OldBugReportDetailPage({ params }: Props) {
  const { ma } = await params;
  redirect(`${SUPPORT_PATH}/${encodeURIComponent(decodeURIComponent(ma))}`);
}
