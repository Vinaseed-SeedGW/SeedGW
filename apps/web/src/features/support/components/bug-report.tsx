'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { formatDateTime } from '@seedgw/contracts/format';
import { SUPPORT_PATH } from '@seedgw/contracts/landing';
import {
  bugReportForm,
  type BugReportForm,
  type SupportDetail,
  type SupportListResult,
} from '@seedgw/contracts/support';
import { BUG_REPORT_MAX_FILES } from '@seedgw/contracts/support-files';
import { Form } from '@seedgw/ui/form';
import { useToast } from '@seedgw/ui/toast';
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

// A12 (quyết định 37): form một màn chỉ có nội dung và ảnh; trang đang mở, trình duyệt tự gắn vào phiếu.
// 10/12/2026: đổi tên Báo lỗi thành Hỗ trợ, liên hệ Zalo, điện thoại, email hiện thành thẻ phía trên.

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
      successMessage={(data) => `Đã gửi yêu cầu ${data.code}`}
      onSuccess={(data) => {
        // Form.Root đặt lại theo giá trị vừa gửi; gửi xong thì xoá trắng để gửi yêu cầu khác.
        form.reset({ body: '' });
        onCreated(data.code);
      }}
    >
      <Form.Field
        name="body"
        label="Nội dung cần hỗ trợ"
        hint="Bạn đang làm gì, gặp vấn đề gì, lặp lại nhiều lần hay chỉ một lần."
      >
        <Form.Textarea rows={5} maxLength={4000} onPaste={picker.meta.onPaste} />
      </Form.Field>
      <AttachmentField picker={picker} inputId="bug-report-files" />
      <Form.Error />
      <Form.Actions>
        <Form.Submit>Gửi yêu cầu</Form.Submit>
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
        Yêu cầu tôi đã gửi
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
          <ul className="mt-3 grid gap-2.5" aria-label="Đang tải">
            {[0, 1, 2].map((key) => (
              <li key={key} className="tech-shimmer h-18 rounded-2xl" />
            ))}
          </ul>
        )
      ) : list.items.length === 0 ? (
        <div className="tech-panel mt-3 rounded-2xl p-6 text-center text-text-muted">
          Bạn chưa gửi yêu cầu nào.
        </div>
      ) : (
        <ul className="mt-3 grid gap-2.5">
          {list.items.map((item) => (
            <li key={item.code}>
              <Link
                href={`${SUPPORT_PATH}/${item.code}`}
                className="tech-card grid gap-1.5 rounded-2xl px-4 py-3"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 font-bold break-words text-text">{item.title}</span>
                  {item.unread ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-primary-foreground">
                      <span className="tech-blink size-1.5 rounded-full bg-surface" aria-hidden />
                      Mới trả lời
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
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

/** Phần gửi yêu cầu của trang Hỗ trợ: form bên trái, Yêu cầu tôi đã gửi bên phải; dưới 1024 px xếp một cột. */
export function BugReportHome({ recipient }: { recipient: string }) {
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section
        aria-labelledby="bug-report-create"
        className="tech-panel tech-reveal rounded-2xl p-5 sm:p-6"
      >
        <h2 id="bug-report-create" className="text-lg font-bold text-brand">
          Gửi yêu cầu hỗ trợ
        </h2>
        <p className="mt-1 mb-4 text-sm text-text-muted">
          Gửi tới {recipient}. Trang bạn vừa mở được gắn kèm để quản trị biết vấn đề ở đâu.
        </p>
        {lastCode ? (
          <p className="mb-4 flex items-start gap-2.5 rounded-xl border border-tech-emerald/25 bg-tech-mint-soft px-3.5 py-2.5">
            <CheckCircle2 size={20} aria-hidden className="mt-0.5 flex-none text-brand" />
            <span>
              Đã gửi, mã phiếu <strong>{lastCode}</strong>.{' '}
              <Link
                href={`${SUPPORT_PATH}/${lastCode}`}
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
      </section>
      <div className="tech-panel tech-reveal tech-delay-1 rounded-2xl p-5 sm:p-6">
        <MyBugReports version={version} />
      </div>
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
