import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { periodRange, ratioPercent } from '@seedgw/contracts/dashboard';
import type {
  FastWebhookPayload,
  HubDashboardQuery,
  HubSummaryQuery,
} from '@seedgw/contracts/external-api';
import { vietnamDayStart, vietnamNextDayStart, vietnamToday } from '@seedgw/contracts/format';
import { db } from '@seedgw/db/client';
import { getOrgUnitTreeIds } from '@seedgw/db/org-units';
import { resolveExternalUser, systemWideScopedDb } from '@/server/auth/external-api';
import { requestFastSync } from '@/server/integrations/fast-sync-queue';

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export async function readExternalHubSummary(query: HubSummaryQuery) {
  const today = vietnamToday();
  const todayRange = { gte: vietnamDayStart(today), lt: vietnamNextDayStart(today) };

  if (query.employeeCode) {
    const user = await resolveExternalUser(query.employeeCode);
    if (!user) return { ok: false as const, reason: 'USER_NOT_FOUND' as const };

    const [
      pendingApprovals,
      pendingDealerProposals,
      pendingLocations,
      pendingSupport,
      unreadNotifications,
      todayVisits,
    ] = await Promise.all([
      user.permissions.has('sales.approval.review')
        ? user.scoped.approvalRequest.count({
            where: {
              currentApproverId: user.id,
              status: { in: ['PENDING_MANAGER', 'PENDING_LEADER'] },
            },
          })
        : Promise.resolve(0),
      user.permissions.has('sales.approval.review')
        ? user.scoped.dealerProposal.count({
            where: { status: 'PENDING', currentApproverId: user.id },
          })
        : Promise.resolve(0),
      user.permissions.has('admin.dealer-location.approve')
        ? user.scoped.dealerLocationProposal.count({ where: { status: 'PENDING' } })
        : Promise.resolve(0),
      user.permissions.has('support.request.manage')
        ? user.scoped.supportRequest.count({
            where: { status: { in: ['NEW', 'IN_PROGRESS', 'WAITING_REQUESTER'] } },
          })
        : Promise.resolve(0),
      user.scoped.pushMessage.count({ where: { userId: user.id, readAt: null } }),
      user.scoped.checkIn.count({ where: { capturedAt: todayRange } }),
    ]);

    return {
      ok: true as const,
      data: {
        mode: 'USER' as const,
        user: {
          employeeCode: user.employeeCode,
          fullName: user.fullName,
          orgUnitName: user.orgUnitName,
          dataScope: user.dataScope,
        },
        pending: {
          total: pendingApprovals + pendingDealerProposals + pendingLocations + pendingSupport,
          approvals: pendingApprovals,
          dealerProposals: pendingDealerProposals,
          dealerLocations: pendingLocations,
          supportRequests: pendingSupport,
        },
        unreadNotifications,
        todayVisits,
        links: { hub: '/hub', dashboard: '/dashboard', notifications: '/thong-bao' },
      },
    };
  }

  const scoped = systemWideScopedDb();
  const [
    activeStaff,
    todayVisits,
    todayStaffRows,
    pendingApprovals,
    pendingDealerProposals,
    pendingLocations,
    pendingSupport,
  ] = await Promise.all([
    scoped.user.count({
      where: { isActive: true, roles: { some: { role: { code: 'staff' } } } },
    }),
    scoped.checkIn.count({ where: { capturedAt: todayRange } }),
    scoped.checkIn.groupBy({ by: ['userId'], where: { capturedAt: todayRange } }),
    scoped.approvalRequest.count({
      where: { status: { in: ['PENDING_MANAGER', 'PENDING_LEADER'] } },
    }),
    scoped.dealerProposal.count({ where: { status: 'PENDING' } }),
    scoped.dealerLocationProposal.count({ where: { status: 'PENDING' } }),
    scoped.supportRequest.count({
      where: { status: { in: ['NEW', 'IN_PROGRESS', 'WAITING_REQUESTER'] } },
    }),
  ]);

  return {
    ok: true as const,
    data: {
      mode: 'SYSTEM' as const,
      today: {
        date: today,
        visits: todayVisits,
        staffCheckedIn: todayStaffRows.length,
        activeStaff,
      },
      pending: {
        total: pendingApprovals + pendingDealerProposals + pendingLocations + pendingSupport,
        approvals: pendingApprovals,
        dealerProposals: pendingDealerProposals,
        dealerLocations: pendingLocations,
        supportRequests: pendingSupport,
      },
      links: { hub: '/hub', dashboard: '/dashboard' },
    },
  };
}

export async function readExternalHubDashboard(query: HubDashboardQuery) {
  const today = vietnamToday();
  const range =
    query.from || query.to
      ? periodRange('tuy-chon', today, { from: query.from, to: query.to })
      : periodRange('thang-nay', today);
  const fromDate = vietnamDayStart(range.from);
  const toDate = vietnamNextDayStart(range.to);
  const todayRange = { gte: vietnamDayStart(today), lt: vietnamNextDayStart(today) };

  const user = query.employeeCode ? await resolveExternalUser(query.employeeCode) : null;
  if (query.employeeCode && !user) {
    return { ok: false as const, reason: 'USER_NOT_FOUND' as const };
  }

  let unitIds: string[] | null = null;
  if (query.orgUnitCode) {
    const unit = await db.orgUnit.findFirst({
      where: { code: query.orgUnitCode },
      select: { id: true },
    });
    if (!unit) return { ok: false as const, reason: 'UNIT_NOT_FOUND' as const };
    unitIds = await getOrgUnitTreeIds(unit.id);
  }

  const scoped = user ? user.scoped : systemWideScopedDb();
  const checkInScope: Prisma.CheckInWhereInput = {
    ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
  };
  const inPeriod: Prisma.CheckInWhereInput = {
    ...checkInScope,
    capturedAt: { gte: fromDate, lt: toDate },
  };

  const [
    visits,
    flagged,
    withNoteVisits,
    roadSum,
    gpsSum,
    activeDealers,
    coveredDealers,
    todayUsers,
    staffTotal,
    newDealers,
    newCustomers,
  ] = await Promise.all([
    scoped.checkIn.count({ where: inPeriod }),
    scoped.checkIn.count({ where: { ...inPeriod, flags: { isEmpty: false } } }),
    scoped.checkIn.count({ where: { ...inPeriod, note: { not: '' } } }),
    scoped.checkIn.aggregate({
      where: { AND: [inPeriod, { roadDistanceKm: { not: null } }] },
      _sum: { roadDistanceKm: true },
    }),
    scoped.checkIn.aggregate({
      where: { AND: [inPeriod, { roadDistanceKm: null }] },
      _sum: { gpsDistanceKm: true },
    }),
    // A11: điểm check-in không thuộc đơn vị nào; mẫu số là toàn bộ điểm đang hoạt động, số được ghé đếm từ
    // lượt check-in trong phạm vi.
    db.dealer.count({ where: { status: 'ACTIVE' } }),
    scoped.checkIn
      .groupBy({ by: ['dealerId'], where: { ...inPeriod, dealerId: { not: null } } })
      .then((rows) => rows.length),
    scoped.checkIn.groupBy({ by: ['userId'], where: { ...checkInScope, capturedAt: todayRange } }),
    scoped.user.count({
      where: {
        isActive: true,
        roles: { some: { role: { code: 'staff' } } },
        ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
      },
    }),
    scoped.dealerProposal.count({
      where: {
        status: 'APPROVED',
        reviewedAt: { gte: fromDate, lt: toDate },
        ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
      },
    }),
    scoped.customer.count({
      where: {
        createdAt: { gte: fromDate, lt: toDate },
        ...(unitIds ? { orgUnitId: { in: unitIds } } : {}),
      },
    }),
  ]);

  const km = round3((roadSum._sum.roadDistanceKm ?? 0) + (gpsSum._sum.gpsDistanceKm ?? 0));
  const validVisits = Math.max(0, visits - flagged);

  return {
    ok: true as const,
    data: {
      period: range,
      scope: user
        ? { employeeCode: user.employeeCode, dataScope: user.dataScope }
        : { employeeCode: null, dataScope: 'ALL' as const },
      kpi: {
        visits,
        validVisits,
        flaggedVisits: flagged,
        validRatePercent: ratioPercent(validVisits, visits),
        withNoteVisits,
        withNoteRatePercent: ratioPercent(withNoteVisits, visits),
        coverage: {
          covered: coveredDealers,
          active: activeDealers,
          ratePercent: ratioPercent(coveredDealers, activeDealers),
        },
        staffCheckedInToday: todayUsers.length,
        staffTotal,
        km,
        newDealers,
        newCustomers,
      },
      links: { dashboard: '/dashboard' },
    },
  };
}

export async function readExternalFastStatus() {
  const [setting, latestRun, fastCustomers, dealersWithFastCode] = await Promise.all([
    db.integrationSetting.findUnique({
      where: { key: 'fast.connection' },
      select: { updatedAt: true },
    }),
    db.fastSyncRun.findFirst({
      orderBy: { startedAt: 'desc' },
      select: {
        id: true,
        trigger: true,
        status: true,
        startedAt: true,
        finishedAt: true,
        fetched: true,
        created: true,
        updated: true,
        failed: true,
        message: true,
      },
    }),
    db.fastCustomer.count(),
    db.dealer.count({ where: { code: { not: null } } }),
  ]);

  return {
    configured: setting !== null,
    updatedAt: setting?.updatedAt.toISOString() ?? null,
    webhookReady: (process.env.FAST_WEBHOOK_SECRET?.trim().length ?? 0) >= 16,
    fastCustomers,
    dealersWithFastCode,
    latestRun: latestRun
      ? {
          ...latestRun,
          startedAt: latestRun.startedAt.toISOString(),
          finishedAt: latestRun.finishedAt?.toISOString() ?? null,
        }
      : null,
  };
}

export async function receiveFastWebhookEvent(data: FastWebhookPayload) {
  const idempotencyKey = `fast-webhook:${data.event}:${data.eventId ?? randomUUID()}`;
  const existing = await db.integrationLog.findUnique({
    where: { idempotencyKey },
    select: { id: true, status: true },
  });
  if (existing) {
    return { duplicate: true, logId: existing.id, status: existing.status, syncQueued: false };
  }

  let syncQueued = false;
  let queueNote: string | null = null;
  if (
    data.event === 'SYNC_REQUEST' ||
    data.event === 'CUSTOMER_UPSERT' ||
    data.event === 'CUSTOMER_INACTIVE'
  ) {
    try {
      await requestFastSync();
      syncQueued = true;
    } catch (error) {
      queueNote = error instanceof Error ? error.message : 'Chưa xếp được hàng đợi đồng bộ.';
    }
  }

  const log = await db.integrationLog.create({
    data: {
      provider: 'FAST_WEBHOOK',
      idempotencyKey,
      status: syncQueued ? 'QUEUED' : 'RECEIVED',
      attempts: 1,
      lastError: queueNote,
      payload: data,
      sentAt: new Date(),
    },
    select: { id: true, status: true },
  });

  return { duplicate: false, logId: log.id, status: log.status, syncQueued };
}
