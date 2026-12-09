'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState, useTransition } from 'react';
import { normalizeSearchText } from '@seedgw/contracts/text';
import type {
  DirectReport,
  DirectReportCandidate,
  DirectReportsPanelData,
} from '@seedgw/contracts/users';
import { ConfirmDialog } from '@seedgw/ui/confirm-dialog';
import { useToast } from '@seedgw/ui/toast';
import { UserStatusBadge } from '@/features/users/components/user-status-badge';
import { updateDirectReportsAction } from '@/server/actions/users';

const ACTION_CLASS =
  'h-9.5 rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft disabled:opacity-70';
const PRIMARY_CLASS =
  'h-9.5 rounded-md bg-brand px-4 font-bold text-primary-foreground hover:bg-brand-hover disabled:opacity-70';
const CONTROL_CLASS = 'h-9.5 w-full rounded-md border border-input bg-surface px-2.5';
const ALL_UNITS = '';

type Props = { managerId: string; managerName: string; data: DirectReportsPanelData };

/** Nhân viên được giao cho một Quản lý (A12: một nhân viên có thể thuộc nhiều Quản lý, Quản lý thấy nhiều tầng). */
export function DirectReportsPanel({ managerId, managerName, data }: Props) {
  return (
    <section className="mt-6 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Nhân viên được giao</h2>
      <p className="mt-1 text-sm text-text-muted">
        Quản lý thấy check-in, bản đồ hành trình và tab Tổng hợp của những người được giao, kể cả
        người được giao cho các Quản lý trong nhóm. Một nhân viên có thể thuộc nhiều Quản lý; thêm ở
        đây không bỏ Quản lý khác của họ.
      </p>
      <ReportList managerId={managerId} managerName={managerName} reports={data.reports} />
      <AddReports
        managerId={managerId}
        candidates={data.candidates}
        orgUnits={data.orgUnits}
        defaultOrgUnitId={data.defaultOrgUnitId}
      />
    </section>
  );
}

function ReportList({
  managerId,
  managerName,
  reports,
}: {
  managerId: string;
  managerName: string;
  reports: DirectReport[];
}) {
  const router = useRouter();
  const [removing, setRemoving] = useState<DirectReport | null>(null);

  if (reports.length === 0) {
    return (
      <p className="mt-3 rounded-md bg-surface-subtle px-3 py-2">
        Chưa có ai trong nhóm. Chọn nhân viên ở phần Thêm vào nhóm bên dưới.
      </p>
    );
  }

  const cell = 'border-b border-border px-2.5 py-2 align-middle';
  return (
    <>
      <p className="mt-3 font-bold">{`${reports.length} người trong nhóm`}</p>
      <div className="mt-2 overflow-x-auto">
        <table className="table-stack w-full border-collapse md:min-w-[520px]">
          <thead>
            <tr className="text-left text-sm text-text-muted">
              <th className={cell}>Nhân viên</th>
              <th className={cell}>Đơn vị</th>
              <th className={cell}>Trạng thái</th>
              <th className={cell}>
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id}>
                <td className={cell} data-label="Nhân viên">
                  <Link
                    href={`/quan-tri/tai-khoan/${report.id}`}
                    className="text-brand hover:underline"
                  >
                    {`${report.employeeCode} - ${report.fullName}`}
                  </Link>
                  {report.jobTitle ? (
                    <span className="block text-sm text-text-muted">{report.jobTitle}</span>
                  ) : null}
                </td>
                <td className={cell} data-label="Đơn vị">
                  {report.orgUnitName ?? <span className="text-text-muted">Chưa có</span>}
                </td>
                <td className={cell} data-label="Trạng thái">
                  <UserStatusBadge status={report.status} />
                </td>
                <td className={`${cell} text-right`}>
                  <button
                    type="button"
                    className="font-bold text-danger hover:underline"
                    onClick={() => setRemoving(report)}
                  >
                    Bỏ khỏi nhóm
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {removing ? (
        <ConfirmDialog
          title="Bỏ khỏi nhóm"
          confirmLabel="Bỏ khỏi nhóm"
          tone="danger"
          successMessage="Đã bỏ khỏi nhóm"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            const result = await updateDirectReportsAction({
              managerId,
              addIds: [],
              removeIds: [removing.id],
            });
            if (result.ok) router.refresh();
            return result;
          }}
        >
          <p>
            {`${removing.employeeCode} - ${removing.fullName} sẽ không còn trong nhóm của ${managerName}. ${managerName} không thấy dữ liệu của người này nữa, trừ khi người này vẫn thuộc nhóm của một Quản lý cấp dưới. Các Quản lý khác của người này giữ nguyên.`}
          </p>
        </ConfirmDialog>
      ) : null}
    </>
  );
}

function AddReports({
  managerId,
  candidates,
  orgUnits,
  defaultOrgUnitId,
}: {
  managerId: string;
  candidates: DirectReportCandidate[];
  orgUnits: DirectReportsPanelData['orgUnits'];
  defaultOrgUnitId: string | null;
}) {
  const router = useRouter();
  const { actions: toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [orgUnitId, setOrgUnitId] = useState(
    defaultOrgUnitId && orgUnits.some((unit) => unit.value === defaultOrgUnitId)
      ? defaultOrgUnitId
      : ALL_UNITS,
  );
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const unitId = useId();
  const searchId = useId();

  const visible = useMemo(() => {
    const search = normalizeSearchText(query);
    return candidates.filter(
      (candidate) =>
        (orgUnitId === ALL_UNITS || candidate.orgUnitId === orgUnitId) &&
        (!search ||
          normalizeSearchText(`${candidate.employeeCode} ${candidate.fullName}`).includes(search)),
    );
  }, [candidates, orgUnitId, query]);

  const allVisibleSelected =
    visible.length > 0 && visible.every((candidate) => selected.has(candidate.id));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisible() {
    setSelected((current) => {
      const next = new Set(current);
      for (const candidate of visible) {
        if (allVisibleSelected) next.delete(candidate.id);
        else next.add(candidate.id);
      }
      return next;
    });
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await updateDirectReportsAction({
        managerId,
        addIds: [...selected],
        removeIds: [],
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.show({ tone: 'success', message: `Đã thêm ${result.data.added} người vào nhóm` });
      setSelected(new Set());
      router.refresh();
    });
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <h3 className="font-bold">Thêm vào nhóm</h3>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor={unitId} className="text-sm text-text-muted">
            Đơn vị
          </label>
          <select
            id={unitId}
            className={CONTROL_CLASS}
            value={orgUnitId}
            onChange={(event) => setOrgUnitId(event.target.value)}
          >
            <option value={ALL_UNITS}>Tất cả đơn vị</option>
            {orgUnits.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={searchId} className="text-sm text-text-muted">
            Tìm nhân viên
          </label>
          <input
            id={searchId}
            type="search"
            className={CONTROL_CLASS}
            placeholder="Mã hoặc họ tên"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-3 rounded-md bg-surface-subtle px-3 py-2">
          Không có nhân viên nào phù hợp. Chọn đơn vị khác hoặc xoá ô tìm.
        </p>
      ) : (
        <div className="mt-3 rounded-md border border-border">
          <label className="flex cursor-pointer items-center gap-2 border-b border-border px-3 py-2 font-bold">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={allVisibleSelected}
              onChange={toggleVisible}
            />
            {`Chọn tất cả ${visible.length} người đang hiện`}
          </label>
          <ul className="max-h-72 overflow-y-auto">
            {visible.map((candidate) => (
              <li key={candidate.id}>
                <label className="flex cursor-pointer items-start gap-2 px-3 py-1.5 hover:bg-brand-soft">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-brand"
                    checked={selected.has(candidate.id)}
                    onChange={() => toggle(candidate.id)}
                  />
                  <span className="min-w-0">
                    {`${candidate.employeeCode} - ${candidate.fullName}`}
                    {candidate.currentManagerLabel ? (
                      <span className="block text-sm text-text-muted">
                        {`Đang thuộc nhóm ${candidate.currentManagerLabel}, thêm vào vẫn giữ nhóm cũ`}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-danger-soft px-2.5 py-2 text-danger">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={PRIMARY_CLASS}
          disabled={selected.size === 0 || isPending}
          onClick={submit}
        >
          {isPending ? 'Đang lưu' : `Thêm ${selected.size} người vào nhóm`}
        </button>
        {selected.size > 0 ? (
          <button
            type="button"
            className={ACTION_CLASS}
            disabled={isPending}
            onClick={() => setSelected(new Set())}
          >
            Bỏ chọn
          </button>
        ) : null}
      </div>
    </div>
  );
}
