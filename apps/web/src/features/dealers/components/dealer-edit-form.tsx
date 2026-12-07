'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import {
  DEALER_STATUS_LABEL,
  updateDealerInput,
  type DealerDetail,
  type DealerFormOptions,
} from '@seedgw/contracts/dealers';
import { PROVINCES } from '@seedgw/contracts/provinces';
import { Form } from '@seedgw/ui/form';
import { updateDealerAction } from '@/server/actions/dealers';
import { DealerLocationPicker } from './dealer-location-picker';

type FormValues = z.input<typeof updateDealerInput>;

const STATUS_OPTIONS = (['ACTIVE', 'INACTIVE'] as const).map((value) => ({
  value,
  label: DEALER_STATUS_LABEL[value],
}));
const PROVINCE_OPTIONS = PROVINCES.map((name) => ({ value: name, label: name }));

type Props = { dealer: DealerDetail; options: DealerFormOptions };

/** A11: Quản trị sửa tên, địa chỉ, toạ độ, trạng thái của điểm check-in. */
export function DealerEditForm({ dealer, options }: Props) {
  const form = useForm<FormValues>({
    resolver: zodResolver(updateDealerInput),
    defaultValues: {
      id: dealer.id,
      name: dealer.name,
      status: dealer.status,
      address: dealer.address,
      provinceName: dealer.provinceName as FormValues['provinceName'],
      lat: dealer.lat === null ? '' : String(dealer.lat),
      lng: dealer.lng === null ? '' : String(dealer.lng),
    },
  });

  return (
    <Form.Root
      form={form}
      action={(values) => updateDealerAction(values)}
      successMessage="Đã lưu điểm check-in"
    >
      <div className="grid gap-x-6 md:grid-cols-2">
        <div>
          <Form.Field name="name" label="Tên điểm">
            <Form.Input autoComplete="off" />
          </Form.Field>
          <Form.Field name="address" label="Địa chỉ">
            <Form.Input autoComplete="off" />
          </Form.Field>
          <Form.Field name="provinceName" label="Tỉnh, thành phố">
            <Form.Select options={PROVINCE_OPTIONS} emptyLabel="Chưa chọn" />
          </Form.Field>
          <Form.Field name="status" label="Trạng thái">
            <Form.ChoiceSelect options={STATUS_OPTIONS} />
          </Form.Field>
        </div>
        <div>
          <Form.Field
            name="lat"
            label="Vĩ độ"
            hint="Gõ tay, chọn trên bản đồ bên dưới, hoặc để lần check-in đầu tiên tại điểm tự đề xuất"
          >
            <Form.Input inputMode="decimal" autoComplete="off" />
          </Form.Field>
          <Form.Field name="lng" label="Kinh độ">
            <Form.Input inputMode="decimal" autoComplete="off" />
          </Form.Field>
          <DealerLocationPicker dealer={dealer} tiles={options.mapTiles} />
        </div>
      </div>
      <Form.Error />
      <Form.Actions>
        <Form.Submit>Lưu</Form.Submit>
      </Form.Actions>
    </Form.Root>
  );
}
