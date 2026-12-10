'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import {
  saveSupportNotifyInput,
  type SupportNotifySettings,
} from '@seedgw/contracts/support-notify';
import { Form } from '@seedgw/ui/form';
import { useToast } from '@seedgw/ui/toast';
import { saveSupportNotifyAction, sendTestEmailAction } from '@/server/actions/settings';

type NotifyFormValues = z.input<typeof saveSupportNotifyInput>;

/**
 * Hỗ trợ (A12, 10/12/2026): email nhận phiếu và thông tin liên hệ hiện trên trang Hỗ trợ. Đổi xong áp ngay cho phiếu
 * tiếp theo.
 */
export function SupportNotifyForm({ notify }: { notify: SupportNotifySettings }) {
  const form = useForm<NotifyFormValues>({
    resolver: zodResolver(saveSupportNotifyInput, undefined, { raw: true }),
    defaultValues: {
      emails: notify.emails.join(', '),
      zaloLink: notify.zaloLink,
      phone: notify.phone,
      contactEmail: notify.contactEmail,
    },
  });

  return (
    <Form.Root form={form} action={saveSupportNotifyAction} successMessage="Đã lưu phần Hỗ trợ">
      <div className="grid gap-3.5">
        <Form.Field
          name="emails"
          label="Email nhận phiếu hỗ trợ"
          hint="Nhiều địa chỉ cách nhau dấu phẩy, tối đa 10. Mỗi phiếu mới và mỗi phiếu được chuyển lên gửi một email. Để trống thì không gửi."
        >
          <Form.Textarea rows={2} maxLength={2000} />
        </Form.Field>
        <p className="font-bold">Liên hệ hiện trên trang Hỗ trợ</p>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Form.Field
            name="zaloLink"
            label="Link Zalo"
            hint="Dạng https://zalo.me/ kèm số điện thoại hoặc mã nhóm. Để trống là ẩn."
          >
            <Form.Input inputMode="url" maxLength={200} />
          </Form.Field>
          <Form.Field name="phone" label="Số điện thoại" hint="Để trống là ẩn.">
            <Form.Input inputMode="tel" maxLength={30} />
          </Form.Field>
          <Form.Field name="contactEmail" label="Email liên hệ" hint="Để trống là ẩn.">
            <Form.Input inputMode="email" maxLength={200} />
          </Form.Field>
        </div>
      </div>
      <Form.Error />
      <Form.Actions>
        <Form.Submit>Lưu phần Hỗ trợ</Form.Submit>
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
