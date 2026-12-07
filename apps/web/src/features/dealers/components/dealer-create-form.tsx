'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { useForm, useFormContext } from 'react-hook-form';
import type { z } from 'zod';
import {
  createDealerWebInput,
  type CreateDealerWebResult,
} from '@seedgw/contracts/dealer-proposals';
import type { DealerFormOptions } from '@seedgw/contracts/dealers';
import { PROVINCES, type ProvinceName } from '@seedgw/contracts/provinces';
import { Form } from '@seedgw/ui/form';
import { createDealerWebAction } from '@/server/actions/dealer-proposals';
import { DealerLocationPicker } from './dealer-location-picker';

// Thêm điểm check-in trên web (26/11/2026, A11 07/12/2026): chỉ tên, địa chỉ, toạ độ; không chọn đơn vị hay
// nhân viên phụ trách.

type FormValues = z.input<typeof createDealerWebInput>;

const PROVINCE_OPTIONS = PROVINCES.map((name) => ({ value: name, label: name }));
const NEW_POINT = { lat: null, lng: null, lastCheckInPoint: null, provinceName: null };

const DEFAULT_VALUES: FormValues = {
  name: '',
  address: '',
  provinceName: null,
  wardName: '',
  lat: '',
  lng: '',
};

type WardList = Record<ProvinceName, readonly string[]>;

/** Danh sách xã, phường (82 KB) chỉ tải khi mở form, không nằm trong gói chung của trang. */
function useWardList(): WardList | null {
  const [wards, setWards] = useState<WardList | null>(null);
  useEffect(() => {
    let active = true;
    void import('@seedgw/contracts/wards').then((module) => {
      if (active) setWards(module.WARDS);
    });
    return () => {
      active = false;
    };
  }, []);
  return wards;
}

/**
 * Địa chỉ theo đơn vị hành chính từ 01/07/2025: tỉnh, xã, phường (không còn huyện), rồi số nhà, thôn, đường.
 * Đổi tỉnh thì bỏ xã không thuộc tỉnh mới. Toạ độ không bắt buộc vì người thêm có thể ở xa điểm.
 */
function PlaceFields() {
  const form = useFormContext<FormValues>();
  const listId = useId();
  const wards = useWardList();
  const provinceName = form.watch('provinceName');
  const options = provinceName && wards ? wards[provinceName] : [];

  useEffect(() => {
    if (!wards) return;
    const ward = form.getValues('wardName');
    if (ward && !(provinceName && wards[provinceName]?.includes(ward))) {
      form.setValue('wardName', '');
    }
  }, [form, provinceName, wards]);

  return (
    <>
      <Form.Field name="provinceName" label="Tỉnh, thành phố">
        <Form.Select options={PROVINCE_OPTIONS} emptyLabel="Chọn tỉnh, thành phố" />
      </Form.Field>
      <Form.Field
        name="wardName"
        label="Xã, phường"
        hint={
          provinceName
            ? 'Không bắt buộc. Gõ vài chữ để chọn trong danh sách xã, phường mới từ 01/07/2025'
            : 'Chọn tỉnh trước'
        }
      >
        <Form.Input list={listId} autoComplete="off" disabled={!provinceName} />
      </Form.Field>
      <datalist id={listId}>
        {options.map((ward) => (
          <option key={ward} value={ward} />
        ))}
      </datalist>
      <Form.Field name="address" label="Địa chỉ" hint="Số nhà, thôn, xóm, đường">
        <Form.Input autoComplete="off" />
      </Form.Field>
    </>
  );
}

function LocationFields({ mapTiles }: { mapTiles: DealerFormOptions['mapTiles'] }) {
  return (
    <>
      <Form.Field
        name="lat"
        label="Vĩ độ"
        hint="Không bắt buộc. Không biết vị trí thì bỏ trống, lần check-in đầu tiên tại điểm sẽ tự đề xuất toạ độ"
      >
        <Form.Input inputMode="decimal" autoComplete="off" />
      </Form.Field>
      <Form.Field name="lng" label="Kinh độ">
        <Form.Input inputMode="decimal" autoComplete="off" />
      </Form.Field>
      <DealerLocationPicker dealer={NEW_POINT} tiles={mapTiles} />
    </>
  );
}

type Props = {
  /** Trang danh sách điểm, để mở điểm vừa tạo. */
  basePath: string;
  mapTiles: DealerFormOptions['mapTiles'];
  /** Câu báo trước khi lưu: tạo luôn, hay chờ ai duyệt. */
  note: string;
  submitLabel: string;
};

/** Sau khi lưu: mở điểm đã tạo hoặc điểm có sẵn; chờ duyệt thì mở tab Điểm mới. */
export function DealerCreateForm({ basePath, mapTiles, note, submitLabel }: Props) {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(createDealerWebInput),
    defaultValues: DEFAULT_VALUES,
  });
  const afterSave = (data: CreateDealerWebResult) => {
    router.push(data.dealerId ? `${basePath}/${data.dealerId}` : `${basePath}/diem-moi`);
  };
  return (
    <Form.Root
      form={form}
      action={(values) => createDealerWebAction(values)}
      successMessage={(data) => data.message}
      onSuccess={afterSave}
    >
      <p className="mb-4 max-w-3xl text-text-muted">{note}</p>
      <div className="grid gap-x-6 md:grid-cols-2">
        <div>
          <Form.Field name="name" label="Tên điểm">
            <Form.Input autoComplete="off" />
          </Form.Field>
          <PlaceFields />
        </div>
        <div>
          <LocationFields mapTiles={mapTiles} />
        </div>
      </div>
      <Form.Error />
      <Form.Actions>
        <Form.Submit>{submitLabel}</Form.Submit>
      </Form.Actions>
    </Form.Root>
  );
}
