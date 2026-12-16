'use client';

import { Download, MapPin, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  CHECK_IN_FLAG_LABEL,
  CHECK_IN_PLACE_KIND_LABEL,
  dayMapLegText,
  formatKm,
  type DayMapCheckIn,
  type DayMapFilterOptions,
  type DayMapInput,
  type DayMapResult,
} from '@seedgw/contracts/check-ins';
import { formatDateTime, isoDateToDisplay } from '@seedgw/contracts/format';
import { DateInput } from '@seedgw/ui/date-input';
import { downloadFile } from '@seedgw/ui/download-file';
import { StatusBadge } from '@seedgw/ui/status-badge';
import { useModalDialog } from '@seedgw/ui/use-modal-dialog';
import { exportCheckInsAction } from '@/server/actions/check-ins';
import type { MapTiles } from './day-map-canvas';

// Bản đồ chỉ tải khi mở trang Bản đồ (AGENTS.md §9), không làm nặng trang Danh sách.
const DayMapCanvas = dynamic(() => import('./day-map-canvas').then((mod) => mod.DayMapCanvas), {
  ssr: false,
  loading: () => <div className="tech-shimmer h-[60vh] min-h-80 w-full rounded-2xl lg:h-[560px]" />,
});

const CONTROL = 'tech-input h-9.5 rounded-xl px-3 text-sm';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function timeOf(iso: string): string {
  return formatDateTime(iso).slice(-5);
}

type Props = {
  input: DayMapInput;
  options: DayMapFilterOptions;
  data: DayMapResult | null;
  tiles: MapTiles;
};

export function DayMapView({ input, options, data, tiles }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<DayMapCheckIn | null>(null);

  function setParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setFocusedId(null);
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  }

  const hasTrip = data !== null && (data.lines.length > 0 || data.checkIns.length > 0);

  return (
    <div className="mt-4 grid gap-4" aria-busy={isPending}>
      <div
        data-guide="map-filters"
        className="tech-glass-surface tech-reveal flex flex-wrap items-end gap-3 rounded-2xl p-4"
      >
        {options.orgUnits.length > 1 ? (
          <label className="grid gap-1 text-xs font-bold text-text-muted uppercase">
            Đơn vị
            <select
              className={`${CONTROL} max-w-72 font-normal text-text normal-case`}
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
        <label className="grid gap-1 text-xs font-bold text-text-muted uppercase">
          Nhân viên
          <select
            className={`${CONTROL} max-w-80 font-normal text-text normal-case`}
            value={input.employeeCode ?? ''}
            onChange={(event) => setParams({ 'nhan-vien': event.target.value || null })}
          >
            <option value="">Chọn nhân viên</option>
            {options.employees.map((employee) => (
              <option key={employee.code} value={employee.code}>
                {employee.code}, {employee.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold text-text-muted uppercase">
          Ngày
          <DateInput
            className="w-40 font-normal text-text normal-case"
            inputClassName={CONTROL}
            value={input.day}
            onValueChange={(value) => {
              if (ISO_DATE.test(value)) setParams({ ngay: isoDateToDisplay(value) });
            }}
          />
        </label>
        {hasTrip && data.checkIns.length > 0 ? (
          <div className="ml-auto">
            <DayExport employeeCode={data.employee.code} day={data.day} />
          </div>
        ) : null}
      </div>

      {!input.employeeCode ? (
        <div className="tech-panel flex flex-col items-center gap-2 rounded-2xl p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-tech-mint-soft text-brand">
            <MapPin size={24} aria-hidden />
          </span>
          <p className="font-bold text-text">Chọn nhân viên để xem hành trình trong ngày</p>
          <p className="text-sm text-text-muted">
            Hệ thống sẽ vẽ tuyến di chuyển, các điểm check-in theo thứ tự và tổng km thực tế.
          </p>
        </div>
      ) : data === null ? (
        <p className="rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 font-bold text-danger">
          Không tìm thấy nhân viên {input.employeeCode} trong phạm vi bạn được xem.
        </p>
      ) : !hasTrip ? (
        <div className="tech-panel rounded-2xl p-8 text-center text-text-muted">
          Không có hành trình ngày {isoDateToDisplay(data.day)} của{' '}
          <strong className="text-text">{data.employee.name}</strong>.
        </div>
      ) : (
        <>
          <Summary data={data} />
          {!data.trackAvailable ? (
            <p className="rounded-xl border border-warning/50 bg-warning-soft px-4 py-2.5 text-sm">
              Vết GPS chỉ giữ 45 ngày nên ngày này chỉ còn các điểm check-in. Km giữa các lượt vẫn
              giữ 18 tháng.
            </p>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div data-guide="map-canvas" className="tech-panel overflow-hidden rounded-2xl p-1.5">
              <DayMapCanvas
                data={data}
                tiles={tiles}
                focusedId={focusedId}
                onSelect={setFocusedId}
                onViewPhoto={setPhoto}
              />
            </div>
            <div
              data-guide="map-timeline"
              className="tech-panel flex flex-col gap-3 rounded-2xl p-4"
            >
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h2 className="text-base font-bold text-brand">Lộ trình check-in</h2>
                <StatusBadge tone="brand">{data.checkIns.length} điểm</StatusBadge>
              </div>
              <ol
                className="grid max-h-[510px] content-start gap-2.5 overflow-y-auto pr-1"
                aria-label="Các lượt check-in trong ngày"
              >
                {data.checkIns.length === 0 ? (
                  <li className="text-sm text-text-muted">
                    Ngày này có ghi hành trình nhưng chưa check-in.
                  </li>
                ) : null}
                {data.checkIns.map((checkIn) => {
                  const selected = focusedId === checkIn.id;
                  return (
                    <li key={checkIn.id}>
                      <button
                        type="button"
                        onClick={() => setFocusedId(checkIn.id)}
                        aria-current={selected ? 'true' : undefined}
                        className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? 'border-tech-emerald bg-tech-mint-soft/75 shadow-xs'
                            : 'border-border bg-surface hover:border-tech-emerald/50 hover:bg-tech-tint/70'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex size-7 flex-none items-center justify-center rounded-full text-xs font-bold transition-colors ${
                            selected
                              ? 'bg-gradient-to-br from-brand to-tech-emerald text-primary-foreground'
                              : 'bg-brand-soft text-brand group-hover:bg-brand group-hover:text-primary-foreground'
                          }`}
                        >
                          {checkIn.order}
                        </span>
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="flex flex-wrap items-center gap-1.5 font-bold text-text">
                            <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-xs text-brand">
                              {timeOf(checkIn.capturedAt)}
                            </span>
                            <span className="min-w-0 break-words">
                              {checkIn.placeName}
                              {checkIn.placeKind === 'OTHER'
                                ? `, ${CHECK_IN_PLACE_KIND_LABEL.OTHER}`
                                : ''}
                            </span>
                          </span>
                          <span className="text-xs text-text-muted">{dayMapLegText(checkIn)}</span>
                          {checkIn.flags.length > 0 ? (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {checkIn.flags.map((flag) => (
                                <StatusBadge key={flag} tone="warning">
                                  {CHECK_IN_FLAG_LABEL[flag]}
                                </StatusBadge>
                              ))}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </>
      )}
      {photo ? <PhotoDialog checkIn={photo} onClose={() => setPhoto(null)} /> : null}
    </div>
  );
}

/** Xuất Excel các lượt check-in của nhân viên trong ngày đang xem, cùng mẫu với trang Danh sách. */
function DayExport({ employeeCode, day }: { employeeCode: string; day: string }) {
  const [isExporting, startExport] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleClick() {
    setErrorMessage(null);
    startExport(async () => {
      const result = await exportCheckInsAction(
        { from: day, to: day, employeeCode, flaggedOnly: false },
        [],
      );
      if (result.ok) downloadFile(result.data);
      else setErrorMessage(result.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="tech-btn-outline inline-flex h-9.5 flex-none items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
        disabled={isExporting}
        onClick={handleClick}
      >
        <Download size={16} aria-hidden />
        {isExporting ? 'Đang xuất...' : 'Xuất Excel ngày này'}
      </button>
      {errorMessage ? (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-1.5 text-sm text-danger">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

function Summary({ data }: { data: DayMapResult }) {
  const items = [
    { label: 'Nhân viên', value: `${data.employee.code}, ${data.employee.name}` },
    { label: 'Lượt check-in', value: String(data.checkIns.length) },
    ...(data.roadKm === null
      ? []
      : [{ label: 'Km theo đường giữa các lượt', value: formatKm(data.roadKm) }]),
    { label: 'Km theo GPS giữa các lượt', value: formatKm(data.checkInKm) },
    {
      label: 'Km theo GPS cả ngày',
      value: data.trackAvailable ? formatKm(data.trackKm) : 'Không còn vết',
    },
    {
      label: 'Ghi hành trình',
      value:
        data.start && data.end ? `${timeOf(data.start.at)} tới ${timeOf(data.end.at)}` : 'Không có',
    },
    { label: 'Đoạn đứt', value: String(data.gaps.length) },
  ];
  return (
    <dl
      data-guide="map-summary"
      className={`tech-panel tech-reveal grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-3 ${
        items.length > 6 ? 'sm:grid-cols-4 xl:grid-cols-7' : 'xl:grid-cols-6'
      }`}
    >
      {items.map((item) => (
        <div key={item.label} className="grid gap-1 rounded-xl bg-tech-tint/65 px-3 py-2.5">
          <dt className="text-xs font-bold text-text-muted">{item.label}</dt>
          <dd className="text-base font-bold text-brand">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PhotoDialog({ checkIn, onClose }: { checkIn: DayMapCheckIn; onClose: () => void }) {
  const { dialogRef, attachDialog } = useModalDialog();
  const title = `Ảnh check-in ${checkIn.order}. ${checkIn.placeName}`;
  return (
    <dialog
      ref={attachDialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="tech-dialog-in m-auto w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-border bg-surface p-5 text-text shadow-2xl backdrop:bg-(--overlay) backdrop:backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="tech-title-gradient text-lg font-bold">{title}</h2>
          <p className="text-sm text-text-muted">{formatDateTime(checkIn.capturedAt)}</p>
        </div>
        <button
          type="button"
          aria-label="Đóng"
          onClick={() => dialogRef.current?.close()}
          className="inline-flex size-8 flex-none items-center justify-center rounded-full bg-surface-subtle text-text-muted transition-colors hover:bg-tech-mint-soft hover:text-brand"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      {checkIn.photoUrl ? (
        // Ảnh tải thẳng từ kho ảnh bằng link có hạn, không qua bộ tối ưu ảnh của Next.
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-tech-tint/50">
          <img
            src={checkIn.photoUrl}
            alt={`Ảnh check-in lúc ${formatDateTime(checkIn.capturedAt)} tại ${checkIn.placeName}`}
            className="max-h-[70vh] w-full object-contain"
          />
        </div>
      ) : null}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="tech-btn-primary h-9.5 rounded-xl px-5 font-bold"
        >
          Đóng
        </button>
      </div>
    </dialog>
  );
}
