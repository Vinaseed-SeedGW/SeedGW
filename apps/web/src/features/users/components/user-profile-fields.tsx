'use client';

import type { UserFormOptions } from '@seedgw/contracts/users';
import { Form } from '@seedgw/ui/form';

export function UserProfileFields({ options }: { options: UserFormOptions }) {
  return (
    <>
      <Form.Field name="fullName" label="Họ tên">
        <Form.Input autoComplete="off" />
      </Form.Field>
      <Form.Field name="phone" label="Số điện thoại">
        <Form.Input inputMode="tel" autoComplete="off" />
      </Form.Field>
      <Form.Field name="email" label="Email">
        <Form.Input type="email" autoComplete="off" />
      </Form.Field>
      <Form.Field name="orgUnitId" label="Đơn vị">
        <Form.Select options={options.orgUnits} emptyLabel="Chọn đơn vị" />
      </Form.Field>
      <Form.Field name="jobTitle" label="Chức danh">
        <Form.Input autoComplete="off" />
      </Form.Field>
      <Form.Field name="hiredAt" label="Ngày vào làm">
        <Form.DateInput />
      </Form.Field>
      <Form.Field
        name="managerIds"
        label="Người quản lý"
        hint="Chọn được nhiều người. Chỉ hiện người có vai trò Quản lý trở lên."
      >
        <Form.MultiPicker
          options={options.managers}
          emptyLabel="Không có"
          placeholder="Gõ mã hoặc tên để tìm"
        />
      </Form.Field>
      <Form.CheckboxGroup name="roleIds" label="Vai trò" options={options.roles} />
    </>
  );
}
