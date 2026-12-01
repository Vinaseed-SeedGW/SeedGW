import { APPROVAL_STATUS_LABEL, type ApprovalStatus } from '@seedgw/contracts/approvals';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';

const TONE: Record<ApprovalStatus, StatusTone> = {
  DRAFT: 'neutral',
  PENDING_MANAGER: 'warning',
  PENDING_LEADER: 'warning',
  RETURNED: 'danger',
  APPROVED: 'brand',
  WITHDRAWN: 'neutral',
};

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  return <StatusBadge tone={TONE[status]}>{APPROVAL_STATUS_LABEL[status]}</StatusBadge>;
}
