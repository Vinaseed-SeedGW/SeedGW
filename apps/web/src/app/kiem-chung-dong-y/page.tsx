import { CircleCheck, CircleX, SearchCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CONSENT_ACTION_LABEL, shortConsentCode } from '@seedgw/contracts/consents';
import { formatDateTime } from '@seedgw/contracts/format';
import { PageHeader } from '@seedgw/ui/page-header';
import { ConsentPageFrame } from '@/features/consents/components/consent-page-frame';
import { signedInUser, verifyConsentCode } from '@/server/queries/consents';

export const metadata: Metadata = { title: 'Kiểm chứng đồng ý' };

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function Check({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <li className={`flex items-center gap-2 font-bold ${ok ? 'text-brand' : 'text-danger'}`}>
      <Icon size={18} aria-hidden />
      <span>
        {label}: {ok ? 'khớp' : 'không khớp'}
      </span>
    </li>
  );
}

export default async function VerifyConsentPage({ searchParams }: PageProps) {
  const user = await signedInUser();
  const raw = (await searchParams).ma;
  const code = typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
  const result = code ? await verifyConsentCode(code) : null;
  const allOk = result
    ? result.contentMatches && result.recordMatches && result.chainMatches
    : false;

  return (
    <ConsentPageFrame>
      <PageHeader.Root>
        <PageHeader.Heading>
          <PageHeader.Title>Kiểm chứng đồng ý</PageHeader.Title>
          <PageHeader.Description>
            Nhập mã kiểm chứng in trên giấy xác nhận (16 ký tự, ví dụ AB12-CD34-EF56-7890) hoặc mã
            đầy đủ 64 ký tự. Hệ thống tính lại mã từ dữ liệu gốc trong sổ đồng ý và đối chiếu.
          </PageHeader.Description>
        </PageHeader.Heading>
      </PageHeader.Root>

      <form
        method="get"
        className="tech-glass-surface tech-reveal mt-5 flex flex-wrap items-end gap-3 rounded-2xl p-4"
      >
        <label className="grid min-w-0 flex-1 gap-1 text-xs font-bold text-text-muted uppercase">
          Mã kiểm chứng
          <input
            name="ma"
            defaultValue={code}
            autoComplete="off"
            placeholder="Ví dụ AB12-CD34-EF56-7890"
            className="tech-input h-10.5 w-full max-w-md rounded-xl px-3.5 text-sm font-normal text-text normal-case"
          />
        </label>
        <button
          type="submit"
          className="tech-btn-primary inline-flex h-10.5 items-center gap-2 rounded-xl px-5 font-bold"
        >
          <SearchCheck size={17} aria-hidden />
          Kiểm chứng
        </button>
      </form>

      {code && !result ? (
        <p
          role="alert"
          className="tech-reveal mt-4 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 font-bold text-danger"
        >
          Không tìm thấy mã này trong sổ đồng ý, hoặc mã thuộc người ngoài phạm vi bạn được xem.
        </p>
      ) : null}

      {result ? (
        <section
          className={`tech-reveal mt-5 rounded-2xl border p-5 shadow-sm ${
            allOk
              ? 'border-tech-emerald/35 bg-tech-mint-soft/75'
              : 'border-danger/40 bg-danger-soft'
          }`}
        >
          <h2 className={`text-lg font-bold ${allOk ? 'text-brand' : 'text-danger'}`}>
            {allOk ? 'Bản ghi nguyên vẹn' : 'Bản ghi không còn nguyên vẹn'}
          </h2>
          <p className="mt-1 text-sm text-text">
            {CONSENT_ACTION_LABEL[result.record.action]} của{' '}
            <strong>{result.record.fullName}</strong> ({result.record.employeeCode}) lúc{' '}
            {formatDateTime(result.record.recordedAt)}, mã{' '}
            <strong>{shortConsentCode(result.record.recordHash)}</strong>.
          </p>
          <ul className="mt-3 grid gap-2 rounded-xl bg-surface/90 p-3.5 text-sm">
            <Check ok={result.contentMatches} label="Toàn văn nội dung" />
            <Check ok={result.recordMatches} label="Thông tin bản ghi" />
            <Check ok={result.chainMatches} label="Nối với dòng trước và dòng sau trong sổ" />
          </ul>
          <Link
            href={`/giay-xac-nhan-dong-y/${result.record.id}${
              result.record.employeeCode === user.employeeCode ? '' : '?ve=quan-tri'
            }`}
            className="tech-btn-outline mt-4 inline-flex h-9.5 items-center rounded-xl px-4 text-sm font-bold"
          >
            Xem giấy xác nhận
          </Link>
        </section>
      ) : null}
    </ConsentPageFrame>
  );
}
