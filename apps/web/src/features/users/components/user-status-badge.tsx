import type { UserStatus } from '@seedgw/contracts/users';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: 'Hoạt động',
  LOCKED: 'Đã khoá',
};

const STATUS_TONE: Record<UserStatus, StatusTone> = {
  ACTIVE: 'brand',
  LOCKED: 'danger',
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <StatusBadge tone={STATUS_TONE[status]}>{USER_STATUS_LABEL[status]}</StatusBadge>;
}
