'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { saveSupportNotifyInput } from '@seedgw/contracts/support-notify';
import { Form } from '@seedgw/ui/form';
import { useToast } from '@seedgw/ui/toast';
import { saveSupportNotifyAction, sendTestEmailAction } from '@/server/actions/settings';

type NotifyFormValues = z.input<typeof saveSupportNotifyInput>;

/** Email nhận báo lỗi và link Zalo cần gấp (A12). Đổi xong áp ngay cho phiếu tiếp theo. */
export function SupportNotifyForm({ emails, zaloLink }: { emails: string[]; zaloLink: string }) {
  const form = useForm<NotifyFormValues>({
    resolver: zodResolver(saveSupportNotifyInput, undefined, { raw: true }),
    defaultValues: { emails: emails.join(', '), zaloLink },
  });

  return (
    <Form.Root form={form} action={saveSupportNotifyAction} successMessage="Đã lưu email nhận">
      <div className="grid gap-3.5">
        <Form.Field
          name="emails"
          label="Email nhận báo lỗi"
          hint="Nhiều địa chỉ cách nhau dấu phẩy, tối đa 10. Mỗi phiếu mới và mỗi phiếu được chuyển lên gửi một email. Để trống thì không gửi."
        >
          <Form.Textarea rows={2} maxLength={2000} />
        </Form.Field>
        <Form.Field
          name="zaloLink"
          label="Link Zalo cần gấp (tuỳ chọn)"
          hint="Dạng https://zalo.me/ kèm số điện thoại hoặc mã nhóm. Có link thì dưới form Báo lỗi hiện dòng Cần gấp: nhắn Zalo; để trống là ẩn."
        >
          <Form.Input inputMode="url" maxLength={200} />
        </Form.Field>
      </div>
      <Form.Error />
      <Form.Actions>
        <Form.Submit>Lưu email nhận</Form.Submit>
      </Form.Actions>
    </Form.Root>
  );
}

export function SendTestEmailButton({ disabled }: { disabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  const { actions: toast } = useToast();

  function send() {
    startTransition(async () => {
      const result = await sendTestEmailAction();
      if (!result.ok) {
        toast.show({ tone: 'error', message: result.message });
        return;
      }
      toast.show(
        result.data.queued
          ? { tone: 'success', message: 'Đã xếp email thử, xem kết quả ở bảng dưới sau ít phút' }
          : {
              tone: 'warning',
              message: 'Đã ghi email thử nhưng hàng đợi chưa nhận, worker gửi bù trong 10 phút',
            },
      );
    });
  }

  return (
    <button
      type="button"
      onClick={send}
      disabled={disabled || isPending}
      className="h-9.5 rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft disabled:opacity-60"
    >
      {isPending ? 'Đang xếp...' : 'Gửi email thử'}
    </button>
  );
}
