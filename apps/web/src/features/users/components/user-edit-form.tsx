'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import {
  updateUserInput,
  type UpdateUserInput,
  type UserDetail,
  type UserFormOptions,
} from '@seedgw/contracts/users';
import { Form } from '@seedgw/ui/form';
import { UserProfileFields } from '@/features/users/components/user-profile-fields';
import { updateUserAction } from '@/server/actions/users';

type UserEditFormProps = {
  user: UserDetail;
  options: UserFormOptions;
  /** Các khung đặt giữa ô nhập và nút Lưu, có nút riêng nên nằm ngoài thẻ form. */
  children?: ReactNode;
};

export function UserEditForm({ user, options, children }: UserEditFormProps) {
  const form = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserInput),
    defaultValues: {
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      email: user.email,
      jobTitle: user.jobTitle,
      hiredAt: user.hiredAt,
      orgUnitId: user.orgUnitId ?? '',
      managerIds: user.managerIds,
      roleIds: user.roleIds,
    },
  });

  return (
    <Form.Root
      form={form}
      action={updateUserAction}
      successMessage="Đã lưu tài khoản"
      after={
        <>
          {children}
          <Form.Error />
          <Form.Actions>
            <Form.Submit>Lưu</Form.Submit>
          </Form.Actions>
        </>
      }
    >
      <UserProfileFields options={options} />
    </Form.Root>
  );
}
