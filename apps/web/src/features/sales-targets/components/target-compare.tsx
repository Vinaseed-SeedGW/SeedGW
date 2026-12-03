import { formatDateTime, formatNumber } from '@seedgw/contracts/format';
import {
  targetPercent,
  type ApprovedTargetValues,
  type SalesTargetSnapshot,
  type TargetProgress,
} from '@seedgw/contracts/sales-targets';
import { FEATURES } from '@seedgw/contracts/features';

type Metric = {
  label: string;
  proposed: number;
  approved: number | null;
  actual: number | null;
  unit: string;
  isRate?: boolean;
};

function metrics(
  proposed: SalesTargetSnapshot,
  approved: ApprovedTargetValues | null,
  progress: TargetProgress,
): Metric[] {
  const showFieldDays =
    proposed.fieldDaysTarget > 0 || (approved?.fieldDaysTarget ?? 0) > 0 || progress.fieldDays > 0;
  const showRoute =
    proposed.routeCompletionTarget > 0 ||
    (approved?.routeCompletionTarget ?? 0) > 0 ||
    progress.routeCompletionPercent !== null;

  return [
    {
      label: 'Lượt ghé thăm',
      proposed: proposed.visitCountTarget,
      approved: approved?.visitCountTarget ?? null,
      actual: progress.visitCount,
      unit: 'lượt',
    },
    {
      label: 'Số đại lý được ghé',
      proposed: proposed.dealerCoverageTarget,
      approved: approved?.dealerCoverageTarget ?? null,
      actual: progress.dealerCoverage,
      unit: 'đại lý',
    },
    ...(showFieldDays
      ? [
          {
            label: 'Số ngày đi thị trường',
            proposed: proposed.fieldDaysTarget,
            approved: approved ? approved.fieldDaysTarget : null,
            actual: progress.fieldDays,
            unit: 'ngày',
          },
        ]
      : []),
    ...(showRoute
      ? [
          {
            label: 'Tỉ lệ hoàn thành tuyến',
            proposed: proposed.routeCompletionTarget,
            approved: approved ? approved.routeCompletionTarget : null,
            actual: progress.routeCompletionPercent,
            unit: '%',
            isRate: true,
          },
        ]
      : []),
    // Thực bán có số khi nối FAST; ẩn tới khi bật FEATURES.sales.
    ...(FEATURES.sales
      ? [
          {
            label: 'Thực bán',
            proposed: proposed.salesKgTarget,
            approved: approved?.salesKgTarget ?? null,
            actual: null,
            unit: 'kg',
          },
        ]
      : []),
  ];
}

export function PercentBar({ percent }: { percent: number | null }) {
  if (percent === null) return null;
  return (
    <span className="mt-1 block h-1.5 w-full max-w-40 overflow-hidden rounded-sm bg-surface-subtle">
      <span className="block h-full bg-brand" style={{ width: `${Math.min(percent, 100)}%` }} />
    </span>
  );
}

type Props = {
  view: {
    proposed: SalesTargetSnapshot;
    approved: ApprovedTargetValues | null;
    progress: TargetProgress;
  };
};

/** Bảng so bản đề nghị với bản đang hiệu lực và kết quả thực tế; % tính theo bản đang hiệu lực. */
export function TargetCompare({ view }: Props) {
  const rows = metrics(view.proposed, view.approved, view.progress);
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="table-stack w-full border-collapse text-left md:min-w-120">
        <thead>
          <tr className="border-b border-border text-sm text-text-muted">
            <th scope="col" className="py-2 pr-3 font-bold">
              Chỉ tiêu
            </th>
            <th scope="col" className="py-2 pr-3 font-bold">
              Đề nghị
            </th>
            <th scope="col" className="py-2 pr-3 font-bold">
              Đang hiệu lực
            </th>
            <th scope="col" className="py-2 font-bold">
              Thực tế trong tháng
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const percent = row.actual === null ? null : targetPercent(row.actual, row.approved);
            const valueWithUnit = (val: number) =>
              row.isRate ? `${formatNumber(val)}%` : `${formatNumber(val)} ${row.unit}`;
            return (
              <tr key={row.label} className="border-b border-border">
                <th scope="row" className="py-2 pr-3 font-normal max-md:font-bold">
                  {row.label}
                </th>
                <td className="py-2 pr-3 font-bold" data-label="Đề nghị">
                  {row.proposed > 0 ? valueWithUnit(row.proposed) : 'Không đặt'}
                </td>
                <td className="py-2 pr-3" data-label="Đang hiệu lực">
                  {row.approved === null ? (
                    <span className="text-text-muted">Chưa có</span>
                  ) : row.approved === 0 ? (
                    <span className="text-text-muted">Không đặt</span>
                  ) : (
                    valueWithUnit(row.approved)
                  )}
                </td>
                <td className="py-2" data-label="Thực tế trong tháng">
                  {row.actual === null ? (
                    <span className="text-text-muted">
                      {row.isRate ? 'Chưa có tuyến' : 'Có khi nối FAST'}
                    </span>
                  ) : (
                    <>
                      {valueWithUnit(row.actual)}
                      {percent !== null
                        ? row.isRate
                          ? row.actual >= (row.approved ?? 0)
                            ? ', đạt chỉ tiêu'
                            : ', chưa đạt'
                          : `, đạt ${formatNumber(percent)}%`
                        : ''}
                      <PercentBar percent={percent} />
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {view.approved ? (
        <p className="mt-2 text-sm text-text-muted">
          Bản đang hiệu lực được duyệt lúc {formatDateTime(view.approved.approvedAt)}.
        </p>
      ) : null}
    </div>
  );
}
