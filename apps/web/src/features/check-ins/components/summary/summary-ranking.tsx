'use client';

import { Download } from 'lucide-react';
import { useState, useTransition } from 'react';
import type { CheckInSummaryInput, SummaryRankingRow } from '@seedgw/contracts/check-in-summary';
import { formatNumber } from '@seedgw/contracts/format';
import { downloadFile } from '@seedgw/ui/download-file';
import { exportSummaryRankingAction } from '@/server/actions/check-in-summary';

function rankBadgeClass(index: number): string {
  if (index === 0) return 'bg-warning text-text shadow-xs';
  if (index === 1) return 'bg-tech-mint-soft text-brand ring-1 ring-tech-emerald/30';
  if (index === 2) return 'bg-brand-soft text-brand';
  return 'bg-surface-subtle text-text-muted';
}

/** Bảng xếp hạng nhân viên có thanh ngang chuyển sắc; xuất Excel đủ mọi người, không chỉ 20 dòng đầu. */
export function SummaryRanking({
  rows,
  total,
  input,
}: {
  rows: SummaryRankingRow[];
  total: number;
  input: CheckInSummaryInput;
}) {
  const [isExporting, startExport] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const max = Math.max(1, ...rows.map((row) => row.visits));

  function handleExport() {
    setErrorMessage(null);
    startExport(async () => {
      const result = await exportSummaryRankingAction(input);
      if (result.ok) downloadFile(result.data);
      else setErrorMessage(result.message);
    });
  }

  if (rows.length === 0) {
    return <p className="text-text-muted">Chưa có nhân viên nào check-in trong kỳ.</p>;
  }
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="tech-btn-outline inline-flex h-9.5 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isExporting}
          onClick={handleExport}
        >
          <Download size={16} aria-hidden />
          {isExporting ? 'Đang xuất...' : 'Xuất Excel'}
        </button>
        <span className="text-sm text-text-muted">
          {total > rows.length
            ? `${rows.length} người đi nhiều nhất trên ${formatNumber(total)} người có check-in.`
            : `${formatNumber(total)} người có check-in.`}
        </span>
        {errorMessage ? (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-1.5 text-sm text-danger">
            {errorMessage}
          </p>
        ) : null}
      </div>
      <div className="overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-tech-tint/80">
            <tr className="border-b border-border text-left text-xs tracking-wide text-brand uppercase">
              <th className="w-12 py-2.5 pr-2 pl-3 font-bold">#</th>
              <th className="py-2.5 pr-3 font-bold">Nhân viên</th>
              <th className="w-[36%] py-2.5 pr-3 font-bold">Lượt</th>
              <th className="py-2.5 pr-3 text-right font-bold">Ngày đi</th>
              <th className="py-2.5 pr-3 text-right font-bold">Km</th>
              <th className="py-2.5 pr-3 text-right font-bold">Cờ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.code}
                className="border-b border-border/60 transition-colors last:border-0 hover:bg-tech-mint-soft/35"
              >
                <td className="py-2.5 pr-2 pl-3">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-bold ${rankBadgeClass(index)}`}
                  >
                    {index + 1}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <span className="font-bold text-text">{row.name}</span>
                  <span className="block text-xs text-text-muted">
                    {row.code}
                    {row.orgUnitName ? `, ${row.orgUnitName}` : ''}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-tech-tint">
                      <div
                        className="tech-bar-grow h-full rounded-full bg-gradient-to-r from-brand via-tech-emerald to-tech-mint"
                        style={{
                          width: `${(row.visits / max) * 100}%`,
                          animationDelay: `${index * 30}ms`,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-bold text-brand">
                      {formatNumber(row.visits)}
                    </span>
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-right font-bold">{formatNumber(row.days)}</td>
                <td className="py-2.5 pr-3 text-right">{formatNumber(row.km)}</td>
                <td
                  className={`py-2.5 pr-3 text-right ${row.flagged > 0 ? 'font-bold text-danger' : 'text-text-muted'}`}
                >
                  {formatNumber(row.flagged)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
