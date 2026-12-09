'use client';

import { Download } from 'lucide-react';
import { useState, useTransition } from 'react';
import type { CheckInSummaryInput, SummaryRankingRow } from '@seedgw/contracts/check-in-summary';
import { formatNumber } from '@seedgw/contracts/format';
import { downloadFile } from '@seedgw/ui/download-file';
import { exportSummaryRankingAction } from '@/server/actions/check-in-summary';

/** Bảng xếp hạng nhân viên có thanh ngang trong ô; xuất Excel đủ mọi người, không chỉ 20 dòng đầu. */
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
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand bg-surface px-3 font-bold text-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50"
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
          <p role="alert" className="rounded-md bg-danger-soft px-2.5 py-1.5 text-danger">
            {errorMessage}
          </p>
        ) : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text-muted">
              <th className="w-8 py-2 pr-2 font-bold">#</th>
              <th className="py-2 pr-3 font-bold">Nhân viên</th>
              <th className="w-[36%] py-2 pr-3 font-bold">Lượt</th>
              <th className="py-2 pr-3 text-right font-bold">Ngày đi</th>
              <th className="py-2 pr-3 text-right font-bold">Km</th>
              <th className="py-2 text-right font-bold">Cờ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.code} className="border-b border-border last:border-0">
                <td className="py-2 pr-2 text-text-muted">{index + 1}</td>
                <td className="py-2 pr-3">
                  <span className="font-bold">{row.name}</span>
                  <span className="block text-text-muted">
                    {row.code}
                    {row.orgUnitName ? `, ${row.orgUnitName}` : ''}
                  </span>
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 rounded-full bg-surface-subtle">
                      <div
                        className="tech-bar-grow h-full rounded-full bg-brand"
                        style={{
                          width: `${(row.visits / max) * 100}%`,
                          animationDelay: `${index * 30}ms`,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-bold">{formatNumber(row.visits)}</span>
                  </div>
                </td>
                <td className="py-2 pr-3 text-right">{formatNumber(row.days)}</td>
                <td className="py-2 pr-3 text-right">{formatNumber(row.km)}</td>
                <td className={`py-2 text-right ${row.flagged > 0 ? 'font-bold text-danger' : ''}`}>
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
