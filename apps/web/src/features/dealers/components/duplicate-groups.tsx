'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  DUPLICATE_TAB_LABEL,
  mergeBlockReason,
  type DuplicateGroup,
  type DuplicateMember,
  type DuplicateTab,
  type ListDuplicatesResult,
} from '@seedgw/contracts/dealer-cleanup';
import { DEALER_COORD_SOURCE_LABEL } from '@seedgw/contracts/dealers';
import { formatNumber } from '@seedgw/contracts/format';
import { ConfirmDialog } from '@seedgw/ui/confirm-dialog';
import { dismissDuplicateAction, mergeDealersAction } from '@/server/actions/dealer-cleanup';

const PRIMARY =
  'inline-flex h-9 items-center rounded-md bg-brand px-3 font-bold text-primary-foreground hover:bg-brand-hover disabled:opacity-50';
const SECONDARY =
  'inline-flex h-9 items-center rounded-md border border-border bg-surface px-3 font-bold hover:bg-brand-soft';

type Dialog = 'merge' | 'dismiss' | null;

/** Ưu tiên giữ điểm có mã FAST, rồi điểm có nhiều check-in nhất. */
function defaultKept(members: readonly DuplicateMember[]): string {
  const sorted = [...members].sort(
    (a, b) => Number(b.hasFastCode) - Number(a.hasFastCode) || b.checkInCount - a.checkInCount,
  );
  return sorted[0]?.id ?? '';
}

function locationText(member: DuplicateMember): string {
  if (!member.hasLocation) return 'Chưa có toạ độ';
  return member.coordSource ? DEALER_COORD_SOURCE_LABEL[member.coordSource] : 'Có toạ độ';
}

function GroupCard({ group, title }: { group: DuplicateGroup; title: string }) {
  const [keptId, setKeptId] = useState(() => defaultKept(group.members));
  const [mergedIds, setMergedIds] = useState<string[]>(() =>
    group.members.length <= 4
      ? group.members.map((m) => m.id).filter((id) => id !== defaultKept(group.members))
      : [],
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  const kept = group.members.find((member) => member.id === keptId);
  const merged = group.members.filter(
    (member) => mergedIds.includes(member.id) && member.id !== keptId,
  );
  const blocked = kept && merged.length > 0 ? mergeBlockReason(kept, merged) : null;

  function toggle(id: string) {
    setMergedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    <section aria-label={title} className="min-w-0 rounded-md border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-brand">{title}</h2>
        <span className="text-sm text-text-muted">{group.members.length} điểm</span>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="table-stack w-full border-collapse text-left text-sm xl:min-w-180">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Giữ lại
              </th>
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Gộp vào
              </th>
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Điểm
              </th>
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Địa chỉ
              </th>
              <th scope="col" className="py-1.5 font-bold">
                Check-in
              </th>
            </tr>
          </thead>
          <tbody>
            {group.members.map((member) => (
              <tr key={member.id} className="border-b border-border align-top">
                <td className="py-1.5 pr-2" data-label="Giữ lại">
                  <input
                    type="radio"
                    name={`giu-${group.kind}-${group.value}`}
                    className="size-4 accent-brand"
                    checked={member.id === keptId}
                    onChange={() => setKeptId(member.id)}
                    aria-label={`Giữ lại ${member.name}`}
                  />
                </td>
                <td className="py-1.5 pr-2" data-label="Gộp vào">
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    disabled={member.id === keptId}
                    checked={member.id !== keptId && mergedIds.includes(member.id)}
                    onChange={() => toggle(member.id)}
                    aria-label={`Gộp ${member.name} vào điểm giữ lại`}
                  />
                </td>
                <td className="py-1.5 pr-2" data-label="Điểm">
                  <a
                    href={`/quan-tri/diem-check-in/${member.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-brand hover:underline"
                  >
                    {member.name}
                  </a>
                </td>
                <td className="py-1.5 pr-2" data-label="Địa chỉ">
                  {member.address}
                  <span className="block text-text-muted">
                    {member.provinceName ?? 'Chưa có tỉnh'}, {locationText(member)}
                  </span>
                </td>
                <td className="py-1.5" data-label="Check-in">
                  {formatNumber(member.checkInCount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {blocked ? (
        <p role="note" className="mt-2 rounded-md bg-warning-soft px-2.5 py-1.5 text-sm">
          {blocked}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={PRIMARY}
          disabled={!kept || merged.length === 0 || blocked !== null}
          onClick={() => setDialog('merge')}
        >
          Gộp {merged.length > 0 ? `${merged.length} điểm` : ''} vào bản giữ lại
        </button>
        <button type="button" className={SECONDARY} onClick={() => setDialog('dismiss')}>
          Không phải trùng
        </button>
      </div>

      {dialog === 'merge' && kept ? (
        <ConfirmDialog
          title="Gộp điểm trùng"
          confirmLabel="Gộp"
          tone="primary"
          successMessage={`Đã gộp ${merged.length} điểm vào ${kept.name}`}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            const result = await mergeDealersAction({
              keptId: kept.id,
              mergedIds: merged.map((member) => member.id),
            });
            return result.ok ? { ok: true } : result;
          }}
        >
          <p>
            Giữ lại <b>{kept.name}</b>. Gộp vào:
          </p>
          <ul className="mt-1 grid gap-0.5">
            {merged.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-text-muted">
            Check-in và đề xuất toạ độ chuyển sang bản giữ lại; bản giữ lại chưa có toạ độ thì lấy
            từ bản gộp. Bản gộp chuyển Ngừng hoạt động, không xoá, có lịch sử gộp.
          </p>
        </ConfirmDialog>
      ) : null}
      {dialog === 'dismiss' ? (
        <ConfirmDialog
          title="Không phải điểm trùng"
          confirmLabel="Xác nhận"
          tone="primary"
          successMessage="Đã ẩn nhóm khỏi danh sách trùng"
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            const result = await dismissDuplicateAction({ kind: group.kind, value: group.value });
            return result.ok ? { ok: true } : result;
          }}
        >
          <p>
            Các điểm trong nhóm là các nơi khác nhau. Nhóm này sẽ không hiện lại trong danh sách
            trùng.
          </p>
        </ConfirmDialog>
      ) : null}
    </section>
  );
}

export function DuplicateGroups({ data, tab }: { data: ListDuplicatesResult; tab: DuplicateTab }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const go = (page: number) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set('trang', String(page));
    router.push(`${pathname}?${next.toString()}`);
  };
  if (data.items.length === 0) {
    return <p className="mt-4 text-text-muted">Không còn nhóm điểm nghi trùng trong nhóm này.</p>;
  }
  return (
    <>
      <div className="mt-4 grid gap-4">
        {data.items.map((group) => (
          <GroupCard
            key={`${group.kind}-${group.value}`}
            group={group}
            title={group.members[0]?.name ?? DUPLICATE_TAB_LABEL[tab]}
          />
        ))}
      </div>
      <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={SECONDARY}
          disabled={data.page <= 1}
          onClick={() => go(data.page - 1)}
        >
          Trang trước
        </button>
        <span className="text-sm text-text-muted">
          Trang {data.page} trên {pages}, {formatNumber(data.total)} nhóm
        </span>
        <button
          type="button"
          className={SECONDARY}
          disabled={data.page >= pages}
          onClick={() => go(data.page + 1)}
        >
          Trang sau
        </button>
      </nav>
    </>
  );
}
