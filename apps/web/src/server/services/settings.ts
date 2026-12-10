import 'server-only';
import type { Prisma } from '@prisma/client';
import { auditChanges, type AuditChanges } from '@seedgw/contracts/audit';
import {
  DEALER_CODE_SEQUENCE_KEY,
  issuedCodeCount,
  resolveSystemSettings,
  type CodeSequenceView,
  type SaveCodeSequenceInput,
  type SaveSystemSettingsInput,
  type SettingKey,
  type SystemSettings,
  type SystemSettingsView,
} from '@seedgw/contracts/settings';
import {
  EMAIL_LOG_SIZE,
  emailStatus,
  resolveSupportNotify,
  SUPPORT_NOTIFY_SETTINGS_KEY,
  supportEmailKind,
  type EmailLogRow,
  type SaveSupportNotifyInput,
  type SupportNotifyView,
} from '@seedgw/contracts/support-notify';
import { db } from '@seedgw/db/client';
import { DomainError } from '@/server/services/domain-error';
import { APP_NAME } from '@seedgw/config/brand';

export type SettingOutcome = { id: string; label: string; changes: AuditChanges };

const GENERAL_SETTINGS_KEY = 'general';
const STALE_FORM_MESSAGE = 'Dữ liệu vừa được người khác sửa, vui lòng tải lại trang';
// Bộ đệm ngắn trong bộ nhớ cho luồng đọc nghiệp vụ (API app, Dashboard); xoá ngay khi lưu Tham số.
const SETTINGS_CACHE_TTL_MS = 30_000;

let cachedSettings: { view: SystemSettingsView; expiresAt: number } | null = null;
let pendingSettingsRead: Promise<SystemSettingsView> | null = null;

export function invalidateSystemSettingsCache(): void {
  cachedSettings = null;
  pendingSettingsRead = null;
}

const SETTING_ROW_SELECT = {
  id: true,
  value: true,
  updatedAt: true,
} satisfies Prisma.SystemSettingSelect;

const CODE_SEQUENCE_SELECT = {
  id: true,
  prefix: true,
  digits: true,
  rangeStart: true,
  rangeEnd: true,
  nextValue: true,
  updatedAt: true,
} satisfies Prisma.CodeSequenceSelect;

function readGeneralRow() {
  return db.systemSetting.findUniqueOrThrow({
    where: { key: GENERAL_SETTINGS_KEY },
    select: SETTING_ROW_SELECT,
  });
}

function readDealerSequenceRow() {
  return db.codeSequence.findUniqueOrThrow({
    where: { key: DEALER_CODE_SEQUENCE_KEY },
    select: CODE_SEQUENCE_SELECT,
  });
}

/** Đọc một tham số cho luồng nghiệp vụ; thiếu dòng cài đặt thì dùng giá trị mặc định. */
export async function readSettingValue<K extends SettingKey>(key: K): Promise<SystemSettings[K]> {
  const now = Date.now();
  if (cachedSettings && cachedSettings.expiresAt > now) {
    return cachedSettings.view.values[key];
  }
  const row = await db.systemSetting.findUnique({
    where: { key: GENERAL_SETTINGS_KEY },
    select: { value: true, updatedAt: true },
  });
  const values = resolveSystemSettings(row?.value);
  if (row) {
    cachedSettings = {
      view: { values, updatedAt: row.updatedAt.toISOString() },
      expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS,
    };
  }
  return values[key];
}

export async function readSystemSettings(options?: {
  fresh?: boolean;
}): Promise<SystemSettingsView> {
  const now = Date.now();
  if (!options?.fresh && cachedSettings && cachedSettings.expiresAt > now) {
    return cachedSettings.view;
  }
  if (!options?.fresh && pendingSettingsRead) return pendingSettingsRead;
  const loader = readGeneralRow()
    .then((row) => {
      const view: SystemSettingsView = {
        values: resolveSystemSettings(row.value),
        updatedAt: row.updatedAt.toISOString(),
      };
      cachedSettings = { view, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
      return view;
    })
    .finally(() => {
      if (pendingSettingsRead === loader) pendingSettingsRead = null;
    });
  if (!options?.fresh) pendingSettingsRead = loader;
  return loader;
}

export async function readDealerCodeSequence(): Promise<CodeSequenceView> {
  const row = await readDealerSequenceRow();
  return {
    prefix: row.prefix,
    digits: row.digits,
    rangeStart: row.rangeStart,
    rangeEnd: row.rangeEnd,
    nextValue: row.nextValue,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function saveSystemSettings(input: SaveSystemSettingsInput): Promise<SettingOutcome> {
  const { expectedUpdatedAt, ...next } = input;
  const current = await readGeneralRow();
  const changes = auditChanges(resolveSystemSettings(current.value), next);
  const outcome = { id: current.id, label: 'Tham số hệ thống', changes };
  if (Object.keys(changes).length === 0) return outcome;

  // So thoi diem cap nhat de hai nguoi cung sua khong ghi de len nhau.
  const { count } = await db.systemSetting.updateMany({
    where: { key: GENERAL_SETTINGS_KEY, updatedAt: new Date(expectedUpdatedAt) },
    data: { value: next, updatedAt: new Date() },
  });
  if (count === 0) throw new DomainError('CONFLICT', STALE_FORM_MESSAGE);
  invalidateSystemSettingsCache();
  return outcome;
}

type DealerSequenceRow = Awaited<ReturnType<typeof readDealerSequenceRow>>;

// Ma da cap van ton tai tren FAST nen phan da dung cua dai khong duoc doi nua.
function assertIssuedRangeKept(current: DealerSequenceRow, next: SaveCodeSequenceInput): void {
  const isFormatChanged =
    next.prefix !== current.prefix ||
    next.digits !== current.digits ||
    next.rangeStart !== current.rangeStart;
  if (isFormatChanged) {
    throw new DomainError(
      'CONFLICT',
      'Dải đã cấp mã nên không đổi được tiền tố, số chữ số và số đầu dải',
    );
  }

  const lastIssued = current.nextValue - 1;
  if (next.rangeEnd < lastIssued) {
    const message = `Số cuối dải không được nhỏ hơn ${lastIssued} vì đã cấp mã đến số này`;
    throw new DomainError('CONFLICT', message, { rangeEnd: message });
  }
}

export async function saveDealerCodeSequence(
  input: SaveCodeSequenceInput,
): Promise<SettingOutcome> {
  const { expectedUpdatedAt, ...next } = input;
  const current = await readDealerSequenceRow();
  const isIssued = issuedCodeCount(current) > 0;
  if (isIssued) assertIssuedRangeKept(current, input);

  const changes = auditChanges(
    {
      prefix: current.prefix,
      digits: current.digits,
      rangeStart: current.rangeStart,
      rangeEnd: current.rangeEnd,
    },
    next,
  );
  const outcome = { id: current.id, label: `Dải mã khách hàng của ${APP_NAME}`, changes };
  if (Object.keys(changes).length === 0) return outcome;

  const { count } = await db.codeSequence.updateMany({
    where: { key: DEALER_CODE_SEQUENCE_KEY, updatedAt: new Date(expectedUpdatedAt) },
    data: {
      ...next,
      nextValue: isIssued ? current.nextValue : next.rangeStart,
      updatedAt: new Date(),
    },
  });
  if (count === 0) throw new DomainError('CONFLICT', STALE_FORM_MESSAGE);
  invalidateSystemSettingsCache();
  return outcome;
}

// ---------- Hỗ trợ: email nhận phiếu, Zalo, số điện thoại, email liên hệ (A12, 10/12/2026) ----------

export async function readSupportNotify(): Promise<SupportNotifyView> {
  const row = await db.systemSetting.findUnique({
    where: { key: SUPPORT_NOTIFY_SETTINGS_KEY },
    select: { value: true, updatedAt: true },
  });
  return { ...resolveSupportNotify(row?.value), updatedAt: row?.updatedAt.toISOString() ?? null };
}

export async function saveSupportNotify(input: SaveSupportNotifyInput): Promise<SettingOutcome> {
  const current = await db.systemSetting.findUnique({
    where: { key: SUPPORT_NOTIFY_SETTINGS_KEY },
    select: { id: true, value: true },
  });
  const before = resolveSupportNotify(current?.value);
  const changes = auditChanges(
    {
      supportNotifyEmails: before.emails.join(', '),
      supportZaloLink: before.zaloLink,
      supportPhone: before.phone,
      supportContactEmail: before.contactEmail,
    },
    {
      supportNotifyEmails: input.emails.join(', '),
      supportZaloLink: input.zaloLink,
      supportPhone: input.phone,
      supportContactEmail: input.contactEmail,
    },
  );
  const value = {
    emails: input.emails,
    zaloLink: input.zaloLink,
    phone: input.phone,
    contactEmail: input.contactEmail,
  };
  const row = await db.systemSetting.upsert({
    where: { key: SUPPORT_NOTIFY_SETTINGS_KEY },
    create: { key: SUPPORT_NOTIFY_SETTINGS_KEY, value },
    update: { value },
    select: { id: true },
  });
  return { id: row.id, label: 'Hỗ trợ', changes };
}

export async function listEmailLog(): Promise<EmailLogRow[]> {
  const rows = await db.emailMessage.findMany({
    orderBy: { createdAt: 'desc' },
    take: EMAIL_LOG_SIZE,
    select: {
      id: true,
      kind: true,
      refCode: true,
      recipients: true,
      status: true,
      error: true,
      attempts: true,
      createdAt: true,
      sentAt: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    kind: supportEmailKind.catch('CREATED').parse(row.kind),
    status: emailStatus.catch('PENDING').parse(row.status),
    createdAt: row.createdAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
  }));
}
