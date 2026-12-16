import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { PageHeader } from '@seedgw/ui/page-header';
import { GuideCenter } from '@/features/guide/components/guide-center';
import { requirePermission } from '@/server/auth/can';

export const metadata: Metadata = { title: 'Hướng dẫn sử dụng' };

function resolveGuideVideo(): { src: string; fileName: string } | null {
  const candidates = [
    { fileName: 'seedgw-hdsd.mp4', src: '/hdsd/seedgw-hdsd.mp4' },
    { fileName: 'seedgw-hdsd.webm', src: '/hdsd/seedgw-hdsd.webm' },
  ];
  // Khi chay dev hoac standalone, process.cwd() nam tai apps/web hoac thu muc goc monorepo.
  const roots = [
    join(process.cwd(), 'public', 'hdsd'),
    join(process.cwd(), 'apps', 'web', 'public', 'hdsd'),
  ];
  for (const candidate of candidates) {
    if (roots.some((dir) => existsSync(join(dir, candidate.fileName)))) {
      return candidate;
    }
  }
  return null;
}

export default async function GuidePage() {
  await requirePermission('sales.check-in.read');
  const video = resolveGuideVideo();

  return (
    <>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Hướng dẫn sử dụng</PageHeader.Title>
          <PageHeader.Description>
            Chọn hướng dẫn tương tác trực tiếp trên từng trang hoặc xem video thao tác chi tiết cho
            App điện thoại và Website SeedGW.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>
      <GuideCenter videoSrc={video?.src ?? null} videoFileName={video?.fileName ?? null} />
    </>
  );
}
