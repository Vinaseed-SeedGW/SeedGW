'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { formatDateTime } from '@seedgw/contracts/format';
import {
  bugReportForm,
  type BugReportForm,
  type SupportDetail,
  type SupportListResult,
} from '@seedgw/contracts/support';
import { BUG_REPORT_MAX_FILES } from '@seedgw/contracts/support-files';
import { Form } from '@seedgw/ui/form';
import { useToast } from '@seedgw/ui/toast';
import { BUG_REPORT_PATH } from '@/features/shell/navigation';
import {
  createSupportRequestAction,
  loadMySupportAction,
  loadSupportDetailAction,
  reopenSupportAction,
} from '@/server/actions/support';
import { LAST_PAGE_STORAGE_KEY } from '../last-page';
import { useSupportEvents } from '../use-support-events';
import { SupportStatusBadge } from './support-badges';
import { AttachmentField, SupportThread, useAttachmentPicker } from './support-thread';

// A12 (quyết định 37): Báo lỗi thay nút nổi Hỗ trợ. Form một màn chỉ có nội dung và ảnh; trang đang mở, trình
// duyệt tự gắn vào phiếu.

const LINK_BUTTON = 'text-sm font-bold text-brand hover:underline disabled:opacity-60';

function readLastPage(): string | undefined {
  try {
    return sessionStorage.getItem(LAST_PAGE_STORAGE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function BugReportCreate({ onCreated }: { onCreated: (code: string) => void }) {
  const picker = useAttachmentPicker(BUG_REPORT_MAX_FILES);
  const form = useForm<BugReportForm>({
    resolver: zodResolver(bugReportForm),
    defaultValues: { body: '' },
  });

  async function submit(values: BugReportForm) {
    const data = new FormData();
    data.set(
      'payload',
      JSON.stringify({
        clientId: crypto.randomUUID(),
        type: 'BUG',
        body: values.body,
        context: {
          page: readLastPage(),
          platform: 'web',
          device: navigator.userAgent.slice(0, 120),
        },
      }),
    );
    for (const file of picker.state.files) data.append('files', file);
    const result = await createSupportRequestAction(data);
    if (result.ok) picker.actions.clear();
    return result;
  }

  return (
    <Form.Root
      form={form}
      action={submit}
      successMessage={(data) => `Đã gửi báo lỗi ${data.code}`}
      onSuccess={(data) => {
        // Form.Root đặt lại theo giá trị vừa gửi; báo lỗi xong thì xoá trắng để gửi lỗi khác.
        form.reset({ body: '' });
        onCreated(data.code);
      }}
    >
      <Form.Field
        name="body"
        label="Nội dung lỗi"
        hint="Bạn đang làm gì, thấy lỗi gì, lỗi lặp lại hay chỉ một lần."
      >
        <Form.Textarea rows={5} maxLength={4000} onPaste={picker.meta.onPaste} />
      </Form.Field>
      <AttachmentField picker={picker} inputId="bug-report-files" />
      <Form.Error />
      <Form.Actions>
        <Form.Submit>Gửi báo lỗi</Form.Submit>
      </Form.Actions>
    </Form.Root>
  );
}

function MyBugReports({ version }: { version: number }) {
  const [list, setList] = useState<SupportListResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();

  const load = useCallback((target: number) => {
    startTransition(async () => {
      const result = await loadMySupportAction({ page: target });
      if (result.ok) {
        setList(result.data);
        setError(null);
      } else setError(result.message);
    });
  }, []);

  useEffect(() => load(page), [load, page, version]);
  useSupportEvents(() => load(page));

  return (
    <section aria-labelledby="my-bug-reports" aria-busy={isPending}>
      <h2 id="my-bug-reports" className="text-lg font-bold">
        Lỗi tôi đã báo
      </h2>
      {error ? (
        <p role="alert" className="mt-2 rounded-md bg-danger-soft px-2.5 py-2 text-danger">
          {error}{' '}
          <button type="button" className={LINK_BUTTON} onClick={() => load(page)}>
            Thử lại
          </button>
        </p>
      ) : null}
      {list === null ? (
        error ? null : (
          <ul className="mt-2 grid gap-2" aria-label="Đang tải">
            {[0, 1, 2].map((key) => (
              <li key={key} className="h-16 animate-pulse rounded-md bg-surface-subtle" />
            ))}
          </ul>
        )
      ) : list.items.length === 0 ? (
        <p className="mt-2 text-text-muted">Bạn chưa báo lỗi nào.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {list.items.map((item) => (
            <li key={item.code}>
              <Link
                href={`${BUG_REPORT_PATH}/${item.code}`}
                className="grid gap-1 rounded-md border border-border bg-surface px-3 py-2 hover:bg-brand-soft"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 font-bold break-words">{item.title}</span>
                  {item.unread ? (
                    <span className="rounded-sm bg-danger px-1.5 text-xs font-bold text-primary-foreground">
                      Mới trả lời
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
                  <SupportStatusBadge status={item.status} />
                  {item.code}, {formatDateTime(item.lastActivityAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {list && list.total > list.pageSize ? (
        <div className="mt-3 flex items-center justify-between text-sm">
          <button
            type="button"
            className={LINK_BUTTON}
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </button>
          <span className="text-text-muted">
            Trang {page} trên {Math.ceil(list.total / list.pageSize)}
          </span>
          <button
            type="button"
            className={LINK_BUTTON}
            disabled={page * list.pageSize >= list.total}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** Trang Báo lỗi: form bên trái, Lỗi tôi đã báo bên phải; dưới 1024 px xếp một cột. */
export function BugReportHome({ recipient, zaloLink }: { recipient: string; zaloLink: string }) {
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section
        aria-labelledby="bug-report-create"
        className="rounded-md border border-border bg-surface p-4"
      >
        <h2 id="bug-report-create" className="text-lg font-bold">
          Gửi báo lỗi
        </h2>
        <p className="mt-1 mb-3 text-sm text-text-muted">
          Gửi tới {recipient}. Trang bạn vừa mở được gắn kèm để quản trị biết lỗi ở đâu.
        </p>
        {lastCode ? (
          <p className="mb-3 flex items-start gap-2 rounded-md bg-brand-soft px-2.5 py-2">
            <CheckCircle2 size={20} aria-hidden className="mt-0.5 flex-none text-brand" />
            <span>
              Đã gửi, mã phiếu <strong>{lastCode}</strong>.{' '}
              <Link
                href={`${BUG_REPORT_PATH}/${lastCode}`}
                className="font-bold text-brand hover:underline"
              >
                Xem phiếu
              </Link>
            </span>
          </p>
        ) : null}
        <BugReportCreate
          onCreated={(code) => {
            setLastCode(code);
            setVersion((value) => value + 1);
          }}
        />
        {zaloLink ? (
          <p className="mt-3 text-sm text-text-muted">
            Cần gấp:{' '}
            <a
              href={zaloLink}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-brand hover:underline"
            >
              nhắn Zalo
            </a>
          </p>
        ) : null}
      </section>
      <MyBugReports version={version} />
    </div>
  );
}

/** Một phiếu của tôi: trao đổi, trả lời, mở lại trong 7 ngày sau khi xong. */
export function BugReportDetail({ code }: { code: string }) {
  const [detail, setDetail] = useState<SupportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { actions: toast } = useToast();

  const load = useCallback(() => {
    startTransition(async () => {
      const result = await loadSupportDetailAction({ code });
      if (result.ok) {
        setDetail(result.data);
        setError(null);
      } else setError(result.message);
    });
  }, [code]);

  useEffect(() => load(), [load]);
  useSupportEvents((changed) => {
    if (changed === null || changed === code) load();
  });

  function reopen() {
    startTransition(async () => {
      const result = await reopenSupportAction({ code });
      if (result.ok) {
        toast.show({ tone: 'success', message: `Đã mở lại phiếu ${code}` });
        load();
      } else toast.show({ tone: 'error', message: result.message });
    });
  }

  if (error && !detail) {
    return (
      <p role="alert" className="rounded-md bg-danger-soft px-2.5 py-2 text-danger">
        {error}{' '}
        <button type="button" className={LINK_BUTTON} onClick={load}>
          Thử lại
        </button>
      </p>
    );
  }
  if (!detail) {
    return (
      <div aria-label="Đang tải" className="grid gap-3">
        <div className="h-8 w-2/3 animate-pulse rounded-md bg-surface-subtle" />
        <div className="h-24 animate-pulse rounded-md bg-surface-subtle" />
      </div>
    );
  }

  return (
    <div className="grid max-w-3xl gap-4" aria-busy={isPending}>
      <div>
        <p className="text-lg font-bold break-words">{detail.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-text-muted">
          <SupportStatusBadge status={detail.status} />
          {detail.code}, gửi {formatDateTime(detail.createdAt)}
          {detail.assigneeName ? `, ${detail.assigneeName} đang xử lý` : ''}
        </p>
      </div>
      <SupportThread.Messages detail={detail} />
      {detail.actions.canReply ? <SupportThread.Composer code={detail.code} onSent={load} /> : null}
      {detail.actions.canReopen ? (
        <div className="border-t border-border pt-3">
          <p className="text-sm text-text-muted">Chưa ổn? Mở lại trong 7 ngày kể từ khi xong.</p>
          <button
            type="button"
            disabled={isPending}
            onClick={reopen}
            className="mt-2 h-9.5 rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft"
          >
            Mở lại
          </button>
        </div>
      ) : null}
    </div>
  );
}
