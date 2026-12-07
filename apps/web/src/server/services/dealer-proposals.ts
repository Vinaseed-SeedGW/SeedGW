import 'server-only';
import type { Prisma } from '@prisma/client';
import { auditChanges, type AuditAction, type AuditChanges } from '@seedgw/contracts/audit';
import {
  addressWithWard,
  DEFAULT_PROPOSED_LEVEL,
  DUPLICATE_RADIUS_M,
  DUPLICATE_REASON_LABEL,
  MY_PROPOSALS_DAYS,
  type CreateDealerWebInput,
  type CreateDealerWebResult,
  type DealerCreateMode,
  type MobileProposalReviewList,
  type ScopedProposalsInput,
  type ApproveDealerProposalInput,
  type DealerProposalRow,
  type DuplicateCandidate,
  type DuplicateReason,
  type ListDealerProposalsInput,
  type ListDealerProposalsResult,
  type MarkDuplicateDealerProposalInput,
  type MyDealerProposalsResult,
  type RejectDealerProposalInput,
} from '@seedgw/contracts/dealer-proposals';
import type { ApprovalChainResult } from '@seedgw/contracts/approvals';
import {
  guessProvinceFromAddress,
  PROVINCES,
  type ProvinceName,
} from '@seedgw/contracts/provinces';
import { vietnamDayStart, vietnamNextDayStart } from '@seedgw/contracts/format';
import { escapeLikePattern, normalizeSearchText } from '@seedgw/contracts/text';
import { distanceMeters } from '@seedgw/contracts/track-distance';
import { isWardOf } from '@seedgw/contracts/wards';
import { db } from '@seedgw/db/client';
import type { MobileUser } from '@/server/auth/mobile';
import { getScopedDb } from '@/server/auth/scoped-db';
import { CHECK_IN_PHOTO_RETENTION_DAYS, fileLink } from '@/server/integrations/object-storage';
import { DomainError } from './domain-error';
import { loadApprovalChain } from './approvals';
import { notifyDealerProposalPending, notifyDealerProposalReview } from './push-events';
import { userSearchWhere } from './user-search';

// Đề xuất đại lý mới (M10). 25/11/2026: Quản lý trực tiếp hoặc Lãnh đạo đơn vị duyệt một bước; Quản trị đơn vị
// chỉ xem, Quản trị hệ thống duyệt thay; người có quyền duyệt tự đề xuất thì tạo luôn.
// 26/11/2026: thêm đại lý trên web cho mọi vai trò, đề xuất nguồn Web không kèm check-in.
// A11 (07/12/2026): đại lý thành Điểm check-in. Điểm mới chỉ gồm tên, địa chỉ, toạ độ, không gán đơn vị hay nhân
// viên phụ trách. Đề xuất vẫn lưu đơn vị của người đề xuất để duyệt theo chuỗi và xem theo phạm vi. Cột số
// điện thoại, cấp của đề xuất là NOT NULL trong CSDL nên đề xuất mới ghi rỗng và cấp mặc định.

const PROPOSAL_SELECT = {
  id: true,
  name: true,
  address: true,
  status: true,
  reviewedAt: true,
  reviewNote: true,
  orgUnitId: true,
  orgUnit: { select: { name: true } },
  proposedById: true,
  proposedBy: { select: { fullName: true, employeeCode: true } },
  reviewedBy: { select: { fullName: true } },
  currentApprover: { select: { fullName: true } },
  dealer: { select: { id: true, name: true } },
  source: true,
  lat: true,
  lng: true,
  provinceName: true,
  wardName: true,
  createdAt: true,
  checkIn: {
    select: {
      capturedAt: true,
      address: true,
      addressOnPhoto: true,
      photoKey: true,
      lat: true,
      lng: true,
      accuracyM: true,
    },
  },
} satisfies Prisma.DealerProposalSelect;

type ProposalRecord = Prisma.DealerProposalGetPayload<{ select: typeof PROPOSAL_SELECT }>;

const PHOTO_RETENTION_MS = CHECK_IN_PHOTO_RETENTION_DAYS * 86_400_000;
const MAX_DUPLICATES = 5;
const METERS_PER_DEGREE = 111_320;

type LatLng = { lat: number; lng: number };

function asProvince(value: string | null): ProvinceName | null {
  return value && (PROVINCES as readonly string[]).includes(value) ? (value as ProvinceName) : null;
}

/** Toạ độ của đề xuất: lúc chụp nếu kèm check-in, không thì toạ độ chọn trên bản đồ khi thêm trên web. */
function pointOf(record: {
  lat: number | null;
  lng: number | null;
  checkIn: { lat: number; lng: number } | null;
}): LatLng | null {
  if (record.checkIn) return { lat: record.checkIn.lat, lng: record.checkIn.lng };
  return record.lat !== null && record.lng !== null ? { lat: record.lat, lng: record.lng } : null;
}

function toRow(
  record: ProposalRecord,
  duplicates: DuplicateCandidate[],
  now: number,
): DealerProposalRow {
  const checkIn = record.checkIn;
  const photoKey =
    checkIn?.photoKey && now - checkIn.capturedAt.getTime() < PHOTO_RETENTION_MS
      ? checkIn.photoKey
      : null;
  const point = pointOf(record);
  return {
    id: record.id,
    name: record.name,
    address: record.address,
    orgUnitId: record.orgUnitId,
    orgUnitName: record.orgUnit?.name ?? null,
    proposedById: record.proposedById,
    proposedByName: record.proposedBy.fullName,
    proposedByCode: record.proposedBy.employeeCode,
    source: record.source,
    capturedAt: (checkIn?.capturedAt ?? record.createdAt).toISOString(),
    checkInAddress: checkIn ? (checkIn.address ?? checkIn.addressOnPhoto) : null,
    lat: point?.lat ?? null,
    lng: point?.lng ?? null,
    provinceName: asProvince(record.provinceName),
    wardName: record.wardName,
    accuracyM: checkIn?.accuracyM ?? null,
    photoUrl: photoKey ? fileLink(photoKey) : null,
    status: record.status,
    reviewedByName: record.reviewedBy?.fullName ?? null,
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    reviewNote: record.reviewNote,
    currentApproverName: record.currentApprover?.fullName ?? null,
    dealer: record.dealer,
    duplicates,
  };
}

/**
 * Điểm có sẵn có thể trùng: cùng tên (bỏ dấu, hoa thường) trong cùng tỉnh, hoặc nằm trong bán kính 100 m quanh
 * điểm chụp (hoặc toạ độ chọn trên web). Chỉ để người duyệt tham khảo, không chặn.
 */
async function findDuplicates(record: {
  name: string;
  address: string;
  provinceName: string | null;
  lat: number | null;
  lng: number | null;
  checkIn: { lat: number; lng: number } | null;
}): Promise<DuplicateCandidate[]> {
  const point = pointOf(record);
  const normalizedName = normalizeSearchText(record.name);
  const province = asProvince(record.provinceName) ?? guessProvinceFromAddress(record.address);
  const or: Prisma.DealerWhereInput[] = [];
  if (normalizedName.length >= 2) {
    or.push({
      searchText: { contains: escapeLikePattern(normalizedName) },
      ...(province ? { provinceName: province } : {}),
    });
  }
  if (point) {
    const dLat = DUPLICATE_RADIUS_M / METERS_PER_DEGREE;
    const dLng =
      DUPLICATE_RADIUS_M /
      (METERS_PER_DEGREE * Math.max(Math.cos((point.lat * Math.PI) / 180), 0.01));
    or.push({
      lat: { gte: point.lat - dLat, lte: point.lat + dLat },
      lng: { gte: point.lng - dLng, lte: point.lng + dLng },
    });
  }
  if (or.length === 0) return [];

  const dealers = await db.dealer.findMany({
    where: { mergedIntoId: null, OR: or },
    take: 40,
    select: { id: true, name: true, address: true, lat: true, lng: true },
  });
  return dealers
    .map((dealer): DuplicateCandidate => {
      const distanceM =
        point && dealer.lat !== null && dealer.lng !== null
          ? Math.round(distanceMeters(point, { lat: dealer.lat, lng: dealer.lng }))
          : null;
      const reasons: DuplicateReason[] = [];
      if (normalizeSearchText(dealer.name) === normalizedName) reasons.push('NAME');
      if (distanceM !== null && distanceM <= DUPLICATE_RADIUS_M) reasons.push('NEARBY');
      return { id: dealer.id, name: dealer.name, address: dealer.address, reasons, distanceM };
    })
    .filter((candidate) => candidate.reasons.length > 0)
    .sort(
      (a, b) =>
        b.reasons.length - a.reasons.length ||
        (a.distanceM ?? Number.MAX_SAFE_INTEGER) - (b.distanceM ?? Number.MAX_SAFE_INTEGER),
    )
    .slice(0, MAX_DUPLICATES);
}

export async function listProposals(
  input: ListDealerProposalsInput,
): Promise<ListDealerProposalsResult> {
  const scoped = await getScopedDb();
  const pending = input.tab === 'cho-duyet';
  const where: Prisma.DealerProposalWhereInput = pending
    ? { status: 'PENDING' }
    : { status: { not: 'PENDING' } };
  const [rows, total] = await Promise.all([
    scoped.dealerProposal.findMany({
      where,
      orderBy: pending
        ? [{ createdAt: 'asc' }, { id: 'asc' }]
        : [{ reviewedAt: 'desc' }, { id: 'asc' }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: PROPOSAL_SELECT,
    }),
    scoped.dealerProposal.count({ where }),
  ]);
  // Chỉ tìm trùng cho đề xuất chờ duyệt; đề xuất đã xử lý xem kết quả ở cột Kết quả.
  return {
    items: await withDuplicates(rows, pending),
    total,
    page: input.page,
    pageSize: input.pageSize,
  };
}

export async function countPendingProposals(): Promise<number> {
  const scoped = await getScopedDb();
  return scoped.dealerProposal.count({ where: { status: 'PENDING' } });
}

async function withDuplicates(
  rows: ProposalRecord[],
  pending: boolean,
): Promise<DealerProposalRow[]> {
  const duplicates = pending ? await Promise.all(rows.map(findDuplicates)) : rows.map(() => []);
  const now = Date.now();
  return rows.map((row, index) => toRow(row, duplicates[index] ?? [], now));
}

/** Tab Đại lý mới ở Cần duyệt: đề xuất đang chờ chính người này duyệt, cũ nhất lên đầu. */
export async function listProposalsForApprover(
  approverId: string,
  page: number,
  pageSize: number,
): Promise<ListDealerProposalsResult> {
  const where: Prisma.DealerProposalWhereInput = {
    status: 'PENDING',
    currentApproverId: approverId,
  };
  const [rows, total] = await Promise.all([
    db.dealerProposal.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: PROPOSAL_SELECT,
    }),
    db.dealerProposal.count({ where }),
  ]);
  return { items: await withDuplicates(rows, true), total, page, pageSize };
}

export async function countProposalsForApprover(approverId: string): Promise<number> {
  return db.dealerProposal.count({ where: { status: 'PENDING', currentApproverId: approverId } });
}

/** Trang Đại lý đề xuất: nhân viên thấy của mình, Quản lý và Lãnh đạo thấy theo phạm vi. */
export async function listScopedProposals(
  input: ScopedProposalsInput,
): Promise<ListDealerProposalsResult> {
  const scoped = await getScopedDb();
  const search = input.q ? escapeLikePattern(input.q) : '';
  const where: Prisma.DealerProposalWhereInput = {
    ...(input.status ? { status: input.status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { address: { contains: search, mode: 'insensitive' } },
            { proposedBy: userSearchWhere(input.q ?? '') },
          ],
        }
      : {}),
    // Đề xuất kèm check-in lọc theo giờ chụp, đề xuất từ web lọc theo giờ gửi.
    ...(input.from || input.to
      ? (() => {
          const range = {
            ...(input.from ? { gte: vietnamDayStart(input.from) } : {}),
            ...(input.to ? { lt: vietnamNextDayStart(input.to) } : {}),
          };
          return {
            AND: [
              { OR: [{ checkIn: { capturedAt: range } }, { checkInId: null, createdAt: range }] },
            ],
          };
        })()
      : {}),
  };
  const [rows, total] = await Promise.all([
    scoped.dealerProposal.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: PROPOSAL_SELECT,
    }),
    scoped.dealerProposal.count({ where }),
  ]);
  return {
    items: await withDuplicates(rows, false),
    total,
    page: input.page,
    pageSize: input.pageSize,
  };
}

const MOBILE_REVIEW_LIMIT = 50;

/** Mục Đại lý mới trong Cần duyệt trên app: tối đa 50 đề xuất chờ người này duyệt. */
export async function listMobileProposalReview(
  approverId: string,
): Promise<MobileProposalReviewList> {
  const { items } = await listProposalsForApprover(approverId, 1, MOBILE_REVIEW_LIMIT);
  return {
    items: items.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      proposedByName: row.proposedByName,
      capturedAt: row.capturedAt,
      checkInAddress: row.checkInAddress,
      duplicates: row.duplicates.map((candidate) => ({
        name: candidate.name,
        reasons: candidate.reasons.map((reason) => DUPLICATE_REASON_LABEL[reason]).join(', '),
      })),
    })),
  };
}

export type ProposalOutcome = {
  proposalId: string;
  dealerId: string | null;
  dealerName: string;
  changes: AuditChanges;
};

/** Người quyết định đề xuất: tài khoản web hoặc app, chỉ cần mã và quyền. */
export type ProposalDecider = { id: string; permissions: ReadonlySet<string> };

type DecisionMode = 'APPROVER' | 'OVERRIDE';

const PENDING_SELECT = {
  id: true,
  status: true,
  name: true,
  address: true,
  orgUnitId: true,
  proposedById: true,
  currentApproverId: true,
  checkInId: true,
  lat: true,
  lng: true,
  provinceName: true,
  wardName: true,
  checkIn: {
    select: { capturedAt: true, lat: true, lng: true, address: true, addressOnPhoto: true },
  },
} satisfies Prisma.DealerProposalSelect;

type PendingProposal = Prisma.DealerProposalGetPayload<{ select: typeof PENDING_SELECT }>;

const STALE_MESSAGE = 'Đề xuất này đã được xử lý, vui lòng tải lại trang';

async function loadPending(id: string): Promise<PendingProposal> {
  const proposal = await db.dealerProposal.findUnique({ where: { id }, select: PENDING_SELECT });
  if (!proposal) throw new DomainError('NOT_FOUND', 'Không tìm thấy đề xuất điểm mới');
  if (proposal.status !== 'PENDING') throw new DomainError('CONFLICT', STALE_MESSAGE);
  return proposal;
}

/**
 * Người đang được giao duyệt thì duyệt; Quản trị hệ thống (quyền duyệt thay) duyệt thay trên web.
 * Quản trị đơn vị chỉ xem, giống Tuyến và Chỉ tiêu.
 */
function decisionMode(
  actor: ProposalDecider,
  proposal: PendingProposal,
  allowOverride: boolean,
): DecisionMode {
  if (proposal.currentApproverId === actor.id && actor.permissions.has('sales.approval.review')) {
    return 'APPROVER';
  }
  if (allowOverride && actor.permissions.has('sales.approval.override')) return 'OVERRIDE';
  throw new DomainError('FORBIDDEN', 'Đề xuất này không chờ bạn duyệt');
}

function withOverrideNote(mode: DecisionMode, note: string): string {
  if (mode !== 'OVERRIDE') return note;
  return note ? `Duyệt thay, ${note}` : 'Duyệt thay';
}

/** Đổi trạng thái chờ duyệt trong giao dịch; hai người cùng bấm thì người sau nhận lỗi. */
async function closePending(
  tx: Prisma.TransactionClient,
  id: string,
  data: Prisma.DealerProposalUncheckedUpdateManyInput,
): Promise<void> {
  const updated = await tx.dealerProposal.updateMany({
    where: { id, status: 'PENDING' },
    data: { ...data, currentApproverId: null },
  });
  if (updated.count === 0) throw new DomainError('CONFLICT', STALE_MESSAGE);
}

/** Lần ghé gần nhất của điểm cho dashboard (K0), không ghi đè lượt mới hơn. */
async function touchLastVisited(
  tx: Prisma.TransactionClient,
  dealerId: string,
  capturedAt: Date,
): Promise<void> {
  await tx.dealer.updateMany({
    where: { id: dealerId, OR: [{ lastVisitedAt: null }, { lastVisitedAt: { lt: capturedAt } }] },
    data: { lastVisitedAt: capturedAt },
  });
}

type DealerValues = Omit<ApproveDealerProposalInput, 'id'>;

/**
 * Tạo điểm với toạ độ lúc chụp (nguồn Từ check-in) hoặc toạ độ chọn trên web (nguồn Nhập tay). Lượt check-in kèm
 * đề xuất được gắn vào điểm mới để tính là một lượt ghé thăm. Đề xuất từ web chưa có toạ độ thì để lần check-in
 * đầu tiên tại điểm đề xuất toạ độ (M4).
 */
async function createDealerFromProposal(
  proposal: PendingProposal,
  values: DealerValues,
  reviewerId: string,
  note: string,
  notify: boolean,
): Promise<ProposalOutcome> {
  const now = new Date();
  const point = pointOf(proposal);
  const checkInId = proposal.checkInId;
  const dealerId = await db.$transaction(async (tx) => {
    const dealer = await tx.dealer.create({
      data: {
        name: values.name,
        level: DEFAULT_PROPOSED_LEVEL,
        address: values.address,
        provinceName: values.provinceName,
        // Người duyệt đổi tỉnh thì xã, phường đã chọn không còn đúng.
        wardName: values.provinceName === proposal.provinceName ? proposal.wardName : null,
        lat: point?.lat ?? null,
        lng: point?.lng ?? null,
        locatedAt: point ? now : null,
        coordSource: point ? (proposal.checkIn ? 'CHECK_IN' : 'MANUAL') : null,
        lastVisitedAt: proposal.checkIn?.capturedAt ?? null,
      },
      select: { id: true },
    });
    await closePending(tx, proposal.id, {
      status: 'APPROVED',
      dealerId: dealer.id,
      reviewedById: reviewerId,
      reviewedAt: now,
      reviewNote: note,
    });
    if (checkInId) {
      await tx.checkIn.update({
        where: { id: checkInId },
        data: {
          placeKind: 'DEALER',
          placeName: values.name,
          dealerId: dealer.id,
          dealerDistanceM: 0,
        },
      });
    }
    return dealer.id;
  });

  if (notify)
    notifyDealerProposalReview(proposal.proposedById, proposal.id, values.name, 'APPROVED');
  return {
    proposalId: proposal.id,
    dealerId,
    dealerName: values.name,
    changes: auditChanges(
      {},
      {
        'Tên điểm': values.name,
        'Địa chỉ': values.address,
        Tỉnh: values.provinceName,
        'Toạ độ': point ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}` : 'Chưa có',
        'Từ đề xuất': proposal.name,
        ...(note ? { 'Ghi chú': note } : {}),
      },
    ),
  };
}

async function attachToExistingDealer(
  proposal: PendingProposal,
  dealer: { id: string; name: string; lat: number | null; lng: number | null },
  reviewerId: string,
  note: string,
  notify: boolean,
): Promise<ProposalOutcome> {
  const checkIn = proposal.checkIn;
  const checkInId = proposal.checkInId;
  const distanceM =
    checkIn && dealer.lat !== null && dealer.lng !== null
      ? distanceMeters(checkIn, { lat: dealer.lat, lng: dealer.lng })
      : null;

  await db.$transaction(async (tx) => {
    await closePending(tx, proposal.id, {
      status: 'DUPLICATE',
      dealerId: dealer.id,
      reviewedById: reviewerId,
      reviewedAt: new Date(),
      reviewNote: note,
    });
    // Đề xuất từ web không có lượt check-in để gắn vào điểm có sẵn.
    if (checkIn && checkInId) {
      await tx.checkIn.update({
        where: { id: checkInId },
        data: {
          placeKind: 'DEALER',
          placeName: dealer.name,
          dealerId: dealer.id,
          dealerDistanceM: distanceM,
        },
      });
      await touchLastVisited(tx, dealer.id, checkIn.capturedAt);
    }
  });

  if (notify)
    notifyDealerProposalReview(proposal.proposedById, proposal.id, proposal.name, 'DUPLICATE');
  return {
    proposalId: proposal.id,
    dealerId: dealer.id,
    dealerName: dealer.name,
    changes: auditChanges(
      { 'Trạng thái': 'Chờ duyệt' },
      { 'Trạng thái': `Trùng điểm có sẵn, ${dealer.name}${note ? `, ${note}` : ''}` },
    ),
  };
}

/** Thông tin như nhân viên đề xuất. */
function valuesAsProposed(proposal: PendingProposal): DealerValues {
  const captured = proposal.checkIn?.address ?? proposal.checkIn?.addressOnPhoto ?? '';
  return {
    name: proposal.name,
    address: proposal.address,
    provinceName:
      asProvince(proposal.provinceName) ??
      guessProvinceFromAddress(proposal.address) ??
      guessProvinceFromAddress(captured),
  };
}

/** Duyệt trên web: người duyệt được sửa tên, địa chỉ, tỉnh. */
export async function approveProposal(
  actor: ProposalDecider,
  input: ApproveDealerProposalInput,
): Promise<ProposalOutcome> {
  const proposal = await loadPending(input.id);
  const mode = decisionMode(actor, proposal, true);
  const values: DealerValues = {
    name: input.name,
    address: input.address,
    provinceName: input.provinceName,
  };
  return createDealerFromProposal(proposal, values, actor.id, withOverrideNote(mode, ''), true);
}

export async function rejectProposal(
  actor: ProposalDecider,
  input: RejectDealerProposalInput,
  allowOverride = true,
): Promise<ProposalOutcome> {
  const proposal = await loadPending(input.id);
  const note = withOverrideNote(decisionMode(actor, proposal, allowOverride), input.note);
  await db.$transaction((tx) =>
    closePending(tx, proposal.id, {
      status: 'REJECTED',
      reviewedById: actor.id,
      reviewedAt: new Date(),
      reviewNote: note,
    }),
  );
  notifyDealerProposalReview(proposal.proposedById, proposal.id, proposal.name, 'REJECTED');
  return {
    proposalId: proposal.id,
    dealerId: null,
    dealerName: proposal.name,
    changes: auditChanges({ 'Trạng thái': 'Chờ duyệt' }, { 'Trạng thái': `Từ chối, ${note}` }),
  };
}

/** Trùng điểm có sẵn: không tạo điểm mới, gắn lượt check-in vào điểm đó. */
export async function markProposalDuplicate(
  actor: ProposalDecider,
  input: MarkDuplicateDealerProposalInput,
): Promise<ProposalOutcome> {
  const proposal = await loadPending(input.id);
  const mode = decisionMode(actor, proposal, true);
  const dealer = await db.dealer.findUnique({
    where: { id: input.dealerId },
    select: { id: true, name: true, lat: true, lng: true, mergedIntoId: true },
  });
  if (!dealer || dealer.mergedIntoId) {
    throw new DomainError('NOT_FOUND', 'Không tìm thấy điểm có sẵn, vui lòng tải lại trang');
  }
  return attachToExistingDealer(
    proposal,
    dealer,
    actor.id,
    withOverrideNote(mode, input.note),
    true,
  );
}

/** Duyệt nhanh trên app: giữ nguyên thông tin như đề xuất. App không duyệt thay. */
export async function approveProposalAsProposed(
  actor: ProposalDecider,
  id: string,
): Promise<ProposalOutcome> {
  const proposal = await loadPending(id);
  decisionMode(actor, proposal, false);
  return createDealerFromProposal(proposal, valuesAsProposed(proposal), actor.id, '', true);
}

/**
 * Người có quyền duyệt (Quản lý, Lãnh đạo đơn vị) tự đề xuất thì tạo điểm luôn. Cùng tên và cách dưới 100 m
 * một điểm có sẵn thì gắn lượt check-in vào điểm đó thay vì tạo trùng.
 */
export type AutoApproveResult = {
  outcome: ProposalOutcome;
  action: 'dealer.proposal.approve' | 'dealer.proposal.duplicate';
};

export async function autoApproveOwnProposal(checkInId: string): Promise<AutoApproveResult | null> {
  const proposal = await db.dealerProposal.findUnique({
    where: { checkInId },
    select: PENDING_SELECT,
  });
  if (!proposal || proposal.status !== 'PENDING') return null;
  return createOrAttach(
    proposal,
    valuesAsProposed(proposal),
    proposal.proposedById,
    'Tự duyệt, người đề xuất có quyền duyệt',
  );
}

/** Tạo điểm luôn; cùng tên và cách dưới 100 m một điểm có sẵn thì gắn vào điểm đó thay vì tạo trùng. */
async function createOrAttach(
  proposal: PendingProposal,
  values: DealerValues,
  actorId: string,
  note: string,
): Promise<AutoApproveResult & { attached: boolean }> {
  const candidates = await findDuplicates(proposal);
  const exact = candidates.find(
    (candidate) => candidate.reasons.includes('NAME') && candidate.reasons.includes('NEARBY'),
  );
  if (exact) {
    const dealer = await db.dealer.findUnique({
      where: { id: exact.id },
      select: { id: true, name: true, lat: true, lng: true },
    });
    if (dealer) {
      const outcome = await attachToExistingDealer(
        proposal,
        dealer,
        actorId,
        'Tự gắn vào điểm có sẵn vì cùng tên, cách dưới 100 m',
        false,
      );
      return { outcome, action: 'dealer.proposal.duplicate', attached: true };
    }
  }
  const outcome = await createDealerFromProposal(proposal, values, actorId, note, false);
  return { outcome, action: 'dealer.proposal.approve', attached: false };
}

// ---------- Web: Thêm điểm (26/11/2026) ----------

/** Người thêm điểm trên web: chỉ cần mã, đơn vị và quyền. */
export type DealerCreator = {
  id: string;
  orgUnitId: string | null;
  permissions: ReadonlySet<string>;
};

/**
 * Cách xử lý khi người này thêm điểm trên web. Quản trị (quyền duyệt điểm mới) và người có quyền duyệt, hoặc tự
 * là người duyệt theo chuỗi, tạo luôn; còn lại chờ người duyệt đầu tiên trong chuỗi.
 */
export async function resolveDealerCreateMode(
  creator: DealerCreator,
): Promise<{ mode: DealerCreateMode; approverId: string | null }> {
  if (creator.permissions.has('admin.dealer-proposal.approve')) {
    return { mode: 'ASSIGN', approverId: null };
  }
  if (creator.permissions.has('sales.approval.review')) return { mode: 'DIRECT', approverId: null };
  const approverId = await resolveProposalApprover(creator.id);
  return approverId === creator.id
    ? { mode: 'DIRECT', approverId: null }
    : { mode: 'APPROVAL', approverId };
}

export type CreateDealerWebOutcome = {
  result: CreateDealerWebResult;
  audits: { action: AuditAction; outcome: ProposalOutcome }[];
};

/**
 * Thêm điểm trên web. Luôn lưu một đề xuất nguồn Web để có lịch sử ở tab Điểm mới, rồi tạo điểm luôn hoặc chờ
 * duyệt tuỳ người thêm.
 */
export async function createDealerFromWeb(
  creator: DealerCreator,
  input: CreateDealerWebInput,
): Promise<CreateDealerWebOutcome> {
  const { mode, approverId } = await resolveDealerCreateMode(creator);

  if (input.wardName && !isWardOf(input.provinceName, input.wardName)) {
    throw new DomainError('VALIDATION', 'Xã, phường không thuộc tỉnh đã chọn', {
      wardName: 'Chọn xã, phường trong danh sách của tỉnh đã chọn',
    });
  }
  const address = addressWithWard(input.address, input.wardName);

  const created = await db.dealerProposal.create({
    data: {
      source: 'WEB',
      checkInId: null,
      orgUnitId: creator.orgUnitId,
      proposedById: creator.id,
      name: input.name,
      phone: '',
      address,
      level: DEFAULT_PROPOSED_LEVEL,
      provinceName: input.provinceName,
      wardName: input.wardName,
      lat: input.lat,
      lng: input.lng,
      currentApproverId: mode === 'APPROVAL' ? approverId : null,
    },
    select: PENDING_SELECT,
  });
  const createdAudit: ProposalOutcome = {
    proposalId: created.id,
    dealerId: null,
    dealerName: input.name,
    changes: auditChanges(
      {},
      {
        'Tên điểm': input.name,
        'Địa chỉ': address,
        Tỉnh: input.provinceName,
        'Toạ độ':
          input.lat !== null && input.lng !== null
            ? `${input.lat.toFixed(5)}, ${input.lng.toFixed(5)}`
            : 'Chưa có',
      },
    ),
  };
  const audits: CreateDealerWebOutcome['audits'] = [
    { action: 'dealer.proposal.create', outcome: createdAudit },
  ];

  if (mode === 'APPROVAL') {
    if (approverId) notifyProposalApprover(approverId, created.id);
    const approver = approverId
      ? await db.user.findUnique({ where: { id: approverId }, select: { fullName: true } })
      : null;
    return {
      result: {
        outcome: 'PENDING',
        proposalId: created.id,
        dealerId: null,
        message: approver
          ? `Đã gửi đề xuất, chờ ${approver.fullName} duyệt`
          : 'Đã gửi đề xuất, chưa có người duyệt nên Quản trị hệ thống sẽ duyệt thay',
      },
      audits,
    };
  }

  const values: DealerValues = { name: input.name, address, provinceName: input.provinceName };
  const done = await createOrAttach(created, values, creator.id, 'Thêm trên web, tạo luôn');
  audits.push({ action: done.action, outcome: done.outcome });
  return {
    result: done.attached
      ? {
          outcome: 'ATTACHED',
          proposalId: created.id,
          dealerId: done.outcome.dealerId,
          message: `Đã có điểm ${done.outcome.dealerName} cùng tên, cách dưới 100 m, không tạo điểm mới`,
        }
      : {
          outcome: 'CREATED',
          proposalId: created.id,
          dealerId: done.outcome.dealerId,
          message: 'Đã thêm điểm check-in',
        },
    audits,
  };
}

/** Người duyệt đầu tiên trong chuỗi (Quản lý trực tiếp nếu đơn vị có cấp Quản lý, không thì Lãnh đạo). */
function approverOf(chain: ApprovalChainResult, proposerId: string): string | null {
  if (!chain.ok) return null;
  if (chain.mode === 'SELF_APPROVED') return proposerId;
  return chain.managerApproverId ?? chain.leaderApproverId;
}

export async function resolveProposalApprover(proposerId: string): Promise<string | null> {
  const { chain } = await loadApprovalChain(db, proposerId);
  return approverOf(chain, proposerId);
}

/**
 * Gọi khi đổi cơ cấu (cùng lúc với phiếu Tuyến, Chỉ tiêu): đề xuất đang chờ chuyển sang người duyệt mới.
 * Không tìm được người duyệt thì để trống, Quản trị hệ thống duyệt thay.
 */
export async function refreshProposalApprovers(): Promise<number> {
  const pending = await db.dealerProposal.findMany({
    where: { status: 'PENDING' },
    select: { id: true, proposedById: true, currentApproverId: true },
  });
  let changed = 0;
  for (const proposal of pending) {
    const approverId = await resolveProposalApprover(proposal.proposedById);
    if (approverId === proposal.currentApproverId) continue;
    const updated = await db.dealerProposal.updateMany({
      where: { id: proposal.id, status: 'PENDING', currentApproverId: proposal.currentApproverId },
      data: { currentApproverId: approverId },
    });
    changed += updated.count;
    if (approverId && updated.count > 0) notifyProposalApprover(approverId, proposal.id);
  }
  return changed;
}

/** Báo người duyệt có đề xuất mới; gọi sau khi lưu check-in kèm đề xuất. */
export function notifyProposalApprover(approverId: string, proposalId: string): void {
  void db.dealerProposal
    .findUnique({
      where: { id: proposalId },
      select: { name: true, proposedBy: { select: { fullName: true } } },
    })
    .then((row) => {
      if (row)
        notifyDealerProposalPending(approverId, proposalId, row.name, row.proposedBy.fullName);
    })
    .catch((error: unknown) => console.error('Khong bao duoc nguoi duyet diem moi', error));
}

/** Đề xuất của chính nhân viên trên app, 90 ngày gần nhất. */
export async function listMyProposals(user: MobileUser): Promise<MyDealerProposalsResult> {
  const since = new Date(Date.now() - MY_PROPOSALS_DAYS * 86_400_000);
  const rows = await db.dealerProposal.findMany({
    where: { proposedById: user.id, createdAt: { gte: since } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      name: true,
      address: true,
      status: true,
      reviewNote: true,
      dealer: { select: { name: true } },
      createdAt: true,
      checkIn: { select: { capturedAt: true } },
    },
  });
  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      capturedAt: (row.checkIn?.capturedAt ?? row.createdAt).toISOString(),
      status: row.status,
      reviewNote: row.reviewNote,
      dealerName: row.dealer?.name ?? null,
    })),
  };
}
