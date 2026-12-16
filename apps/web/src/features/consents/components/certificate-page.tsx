import type { ConsentRecordView } from '@seedgw/contracts/consents';
import { BackArrowLink } from '@/features/shell/components/back-arrow';
import { AppFooter } from '@seedgw/ui/app-footer';
import { MAIN_CONTENT_ID, SkipLink } from '@seedgw/ui/skip-link';
import { ConsentCertificate } from './consent-certificate';
import { PrintButton } from './print-button';

/** Khung trang in giấy xác nhận: không có menu, chỉ nút quay lại và nút in (ẩn khi in). */
export function CertificatePage({
  record,
  backHref,
  backLabel,
}: {
  record: ConsentRecordView;
  backHref: string;
  backLabel: string;
}) {
  return (
    <div className="app-shell">
      <SkipLink />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="tech-grid-canvas flex-1 px-4 py-6 outline-none sm:px-6 print:bg-surface print:p-0"
      >
        <div className="mx-auto w-full max-w-3xl print:max-w-none">
          <div className="tech-glass-surface mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 print:hidden">
            <BackArrowLink href={backHref} label={backLabel} />
            <PrintButton />
          </div>
          <div className="tech-panel rounded-2xl p-2 print:border-0 print:p-0 print:shadow-none">
            <ConsentCertificate record={record} />
          </div>
        </div>
      </main>
      <AppFooter variant="compact" />
    </div>
  );
}
