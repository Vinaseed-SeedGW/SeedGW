import type { Metadata } from 'next';
import { DealerDetailPage } from '@/features/dealers/components/dealer-pages';

export const metadata: Metadata = { title: 'Điểm check-in' };

type PageProps = { params: Promise<{ id: string }> };

export default function QuanTriDealerPage({ params }: PageProps) {
  return <DealerDetailPage basePath="/quan-tri/diem-check-in" params={params} />;
}
