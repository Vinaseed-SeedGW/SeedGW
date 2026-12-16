'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import type { CheckInSummaryInput } from '@seedgw/contracts/check-in-summary';
import type { DayMapFilterOptions } from '@seedgw/contracts/check-ins';
import { DateRangeFilter } from '@/features/shell/components/date-range-filter';

const CONTROL = 'tech-input h-9.5 rounded-xl px-3 text-sm';

/** Bộ lọc trang Tổng hợp nằm trên URL để gửi link được: Từ ngày, Đến ngày, đơn vị, nhân viên. */
export function SummaryFilters({
  input,
  options,
}: {
  input: CheckInSummaryInput;
  options: DayMapFilterOptions;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function setParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  }

  return (
    <div
      className="tech-glass-surface tech-reveal flex flex-wrap items-end gap-4 rounded-2xl p-4"
      aria-busy={isPending}
    >
      <DateRangeFilter from={input.from} to={input.to} hint="Xem tối đa 366 ngày một lần." />
      {options.orgUnits.length > 1 ? (
        <label className="grid min-w-0 gap-1 text-xs font-bold text-text-muted uppercase">
          Đơn vị
          <select
            className={`${CONTROL} w-full max-w-72 font-normal text-text normal-case`}
            value={input.orgUnitId ?? ''}
            onChange={(event) =>
              setParams({ 'don-vi': event.target.value || null, 'nhan-vien': null })
            }
          >
            <option value="">Tất cả đơn vị</option>
            {options.orgUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {options.employees.length > 1 ? (
        <label className="grid min-w-0 gap-1 text-xs font-bold text-text-muted uppercase">
          Nhân viên
          <select
            className={`${CONTROL} w-full max-w-80 font-normal text-text normal-case`}
            value={input.employeeCode ?? ''}
            onChange={(event) => setParams({ 'nhan-vien': event.target.value || null })}
          >
            <option value="">Tất cả nhân viên</option>
            {options.employees.map((employee) => (
              <option key={employee.code} value={employee.code}>
                {employee.code}, {employee.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
