import { redirect } from 'next/navigation';
import { requirePermission } from '@/server/auth/can';

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function buildQuery(raw: Record<string, string | string[] | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string' && value.length > 0) params.set(key, value);
    else if (Array.isArray(value) && value[0]) params.set(key, value[0]);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** 30/11/2026: Thay Tổng quan điều hành trên Hub bằng Dashboard (/dashboard); giữ chuyển hướng cho link cũ. */
export default async function LegacyExecutiveOverviewRedirect({ searchParams }: PageProps) {
  await requirePermission('sales.dashboard.read');
  const raw = await searchParams;
  redirect(`/dashboard${buildQuery(raw)}`);
}
