import { FEATURES } from '@seedgw/contracts/features';
import {
  SUPPORT_DUE_LABEL,
  SUPPORT_SEVERITY_LABEL,
  SUPPORT_STATUS_LABEL,
  SUPPORT_TYPE_LABEL,
  type SupportDueView,
  type SupportSeverity,
  type SupportStatus,
  type SupportType,
} from '@seedgw/contracts/support';
import { formatDateTime } from '@seedgw/contracts/format';
import { StatusBadge, type StatusTone } from '@seedgw/ui/status-badge';

const STATUS_TONE: Record<SupportStatus, StatusTone> = {
  NEW: 'warning',
  IN_PROGRESS: 'brand',
  WAITING_REQUESTER: 'neutral',
  DONE: 'brand-solid',
  CLOSED: 'neutral',
};

export function SupportStatusBadge({ status }: { status: SupportStatus }) {
  return <StatusBadge tone={STATUS_TONE[status]}>{SUPPORT_STATUS_LABEL[status]}</StatusBadge>;
}

/** Loại, kèm mức độ nếu là Báo lỗi. A12 ẩn loại và mức độ: trả null để không hiện. */
export function supportKindText(
  type: SupportType,
  severity: SupportSeverity | null,
): string | null {
  if (!FEATURES.supportSla) return null;
  return severity
    ? `${SUPPORT_TYPE_LABEL[type]}, ${SUPPORT_SEVERITY_LABEL[severity]}`
    : SUPPORT_TYPE_LABEL[type];
}

export function SupportSeverityBadge({ severity }: { severity: SupportSeverity | null }) {
  if (!FEATURES.supportSla || severity !== 'BLOCKER') return null;
  return <StatusBadge tone="danger">{SUPPORT_SEVERITY_LABEL.BLOCKER}</StatusBadge>;
}

/** Hạn phản hồi đầu hoặc hạn xử lý, chỉ hiện với bên xử lý. */
export function SupportDueBadge({ due }: { due: SupportDueView | null }) {
  if (!due) return null;
  const stage = due.stage === 'FIRST_RESPONSE' ? 'phản hồi' : 'xử lý';
  if (due.state === 'ON_TIME') {
    return (
      <span className="text-xs whitespace-nowrap text-text-muted">
        Hạn {stage} {formatDateTime(due.dueAt)}
      </span>
    );
  }
  return (
    <StatusBadge tone={due.state === 'OVERDUE' ? 'danger' : 'warning'} className="font-normal">
      {SUPPORT_DUE_LABEL[due.state]}, hạn {stage} {formatDateTime(due.dueAt)}
    </StatusBadge>
  );
}
