'use client';

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type RowSelectionState,
  type Table,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronsUpDown,
  Columns3,
  Download,
  Inbox,
  Search as SearchIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { cn } from './cn';
import { DateInput } from './date-input';
import { downloadFile } from './download-file';
import { useDismissable } from './use-dismissable';

export type { ColumnDef };

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    label?: string;
    sortKey?: string;
    className?: string;
  }
}

const SEARCH_DEBOUNCE_MS = 300;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const NUMBER_FORMAT = new Intl.NumberFormat('vi-VN');
// Cột chỉ ẩn trên điện thoại cho bảng đủ chỗ thì hiện lại ở dạng thẻ, vì thẻ không thiếu bề ngang.
const PHONE_ONLY_HIDDEN = /(^|\s)max-md:hidden(?=\s|$)/g;
// Cột ẩn tới màn rộng thì giữ ẩn ở dạng thẻ, không thêm lớp hiển thị để khỏi tranh nhau display.
const HIDDEN_WHEN_NARROW = /(^|\s)max-(lg|xl|2xl):hidden(\s|$)/;
// Dạng thẻ bật theo bề rộng khung bảng (dưới 56rem) chứ không theo màn hình, để máy tính bảng và
// màn 1024 px có thanh menu cũng không phải vuốt ngang.
const CONTROL_CLASS = 'tech-input h-9.5 min-w-0 max-w-full rounded-xl px-3 text-sm';
const BUTTON_CLASS =
  'tech-btn-outline inline-flex h-9.5 flex-none items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50';

type ParamUpdates = Record<string, string | null>;
// Go tim kiem dung replace de nut Quay lai khong phai lui qua tung lan go.
type HistoryMode = 'push' | 'replace';

type DataTableContextValue = {
  state: {
    table: Table<unknown>;
    searchText: string;
    sort: string | null;
    selectedIds: string[];
    isPending: boolean;
    readParam: (name: string) => string | null;
  };
  actions: {
    setParams: (updates: ParamUpdates, history?: HistoryMode) => void;
    clearSelection: () => void;
  };
  meta: {
    total: number;
    page: number;
    pageSize: number;
  };
};

const DataTableContext = createContext<DataTableContextValue | null>(null);

export function useDataTable(): DataTableContextValue {
  const value = use(DataTableContext);
  if (!value) throw new Error('Component nay phai nam trong DataTable.Root.');
  return value;
}

type RootProps<TData> = {
  columns: ColumnDef<TData>[];
  data: TData[];
  getRowId: (row: TData) => string;
  total: number;
  page: number;
  pageSize: number;
  children: ReactNode;
};

function Root<TData>({
  columns,
  data,
  getRowId,
  total,
  page,
  pageSize,
  children,
}: RootProps<TData>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  // Du lieu trang moi thi bo chon cu, dat ngay khi render de khong ve thua mot lan.
  const [previousData, setPreviousData] = useState(data);
  if (previousData !== data) {
    setPreviousData(data);
    setRowSelection({});
  }

  const table = useReactTable({
    columns,
    data,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    state: { rowSelection, columnVisibility },
  });

  const setParams = useCallback(
    (updates: ParamUpdates, history: HistoryMode = 'push') => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [name, value] of Object.entries(updates)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }
      const query = next.toString();
      const href = query ? `${pathname}?${query}` : pathname;
      startTransition(() => {
        router[history](href, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const clearSelection = useCallback(() => setRowSelection({}), []);

  const value: DataTableContextValue = {
    state: {
      table: table as unknown as Table<unknown>,
      searchText: searchParams.get('q') ?? '',
      sort: searchParams.get('sap-xep'),
      selectedIds: Object.keys(rowSelection),
      isPending,
      readParam: (name) => searchParams.get(name),
    },
    actions: { setParams, clearSelection },
    meta: { total, page, pageSize },
  };

  return <DataTableContext value={value}>{children}</DataTableContext>;
}

function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="tech-glass-surface tech-reveal mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl p-3">
      {children}
    </div>
  );
}

function Search({ placeholder }: { placeholder: string }) {
  const { state, actions } = useDataTable();
  const [value, setValue] = useState(state.searchText);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSentRef = useRef(state.searchText);

  // Cap nhat o nhap khi URL doi tu ben ngoai, vi du bam nut quay lai.
  useEffect(() => {
    if (state.searchText !== lastSentRef.current) {
      lastSentRef.current = state.searchText;
      setValue(state.searchText);
    }
  }, [state.searchText]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function handleChange(next: string) {
    setValue(next);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      lastSentRef.current = next.trim();
      actions.setParams({ q: next.trim() || null, trang: null }, 'replace');
    }, SEARCH_DEBOUNCE_MS);
  }

  return (
    <div className="relative w-72 max-w-full">
      <SearchIcon
        size={16}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
      />
      <input
        type="search"
        className={cn(CONTROL_CLASS, 'w-full pl-9')}
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
      />
    </div>
  );
}

// Tham số trên URL không phải bộ lọc, không tính vào số bộ lọc đang bật.
const NON_FILTER_PARAMS = new Set(['q', 'trang', 'sap-xep', 'tab']);

/**
 * Bộ lọc của bảng. Dưới 768 px gọn lại sau nút Bộ lọc kèm số bộ lọc đang bật, để danh sách không bị
 * đẩy xuống dưới màn hình đầu; từ 768 px hiện thẳng trên thanh công cụ.
 */
function Filters({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const active = [...searchParams.keys()].filter((key) => !NON_FILTER_PARAMS.has(key)).length;
  return (
    <>
      <button
        type="button"
        className={cn(BUTTON_CLASS, 'md:hidden')}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <SlidersHorizontal size={16} aria-hidden />
        Bộ lọc
        {active > 0 ? (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs leading-5 text-primary-foreground tabular-nums">
            {active}
          </span>
        ) : null}
      </button>
      <div
        id={panelId}
        className={cn(
          'max-w-full min-w-0 flex-wrap items-center gap-2 max-md:w-full max-md:[&>*]:flex-1 max-md:[&>*]:basis-[calc(50%-4px)]',
          open ? 'flex' : 'hidden md:flex',
        )}
      >
        {children}
      </div>
    </>
  );
}

type SelectFilterProps = {
  param: string;
  label: string;
  allLabel: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  // Tham số khác bỏ đi khi đổi bộ lọc này, ví dụ đổi Vùng thì bỏ Tỉnh.
  resetParams?: readonly string[];
};

function SelectFilter({ param, label, allLabel, options, resetParams = [] }: SelectFilterProps) {
  const { state, actions } = useDataTable();
  return (
    <select
      className={CONTROL_CLASS}
      aria-label={label}
      value={state.readParam(param) ?? ''}
      onChange={(event) =>
        actions.setParams({
          [param]: event.target.value || null,
          trang: null,
          ...Object.fromEntries(resetParams.map((name) => [name, null])),
        })
      }
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Bộ lọc chọn một mục hỗ trợ xuống dòng cho nhãn dài (như tên đơn vị) để thanh lọc gọn và cân đối.
 */
function MenuFilter({ param, label, allLabel, options, resetParams = [] }: SelectFilterProps) {
  const { state, actions } = useDataTable();
  const { open, setOpen, containerRef } = useDismissable();
  const current = state.readParam(param) ?? '';
  const selected = options.find((option) => option.value === current);

  function choose(value: string) {
    setOpen(false);
    actions.setParams({
      [param]: value || null,
      trang: null,
      ...Object.fromEntries(resetParams.map((name) => [name, null])),
    });
  }

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="tech-input inline-flex min-h-9.5 w-full min-w-0 items-center justify-between gap-1.5 rounded-xl px-3 py-1 text-left text-sm leading-snug hover:bg-tech-mint-soft/50 md:w-auto md:max-w-52"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="min-w-0 break-words whitespace-normal">{selected?.label ?? allLabel}</span>
        <ChevronDown size={15} className="flex-none text-text-muted" aria-hidden />
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label={label}
          className="tech-dropdown-in absolute top-full left-0 z-20 mt-1.5 max-h-72 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          <button
            type="button"
            role="option"
            aria-selected={current === ''}
            className={cn(
              'block w-full rounded-sm px-2 py-1.5 text-left leading-snug break-words whitespace-normal hover:bg-brand-soft',
              current === '' && 'bg-brand-soft font-bold text-brand',
            )}
            onClick={() => choose('')}
          >
            {allLabel}
          </button>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={current === option.value}
              className={cn(
                'block w-full rounded-sm px-2 py-1.5 text-left leading-snug break-words whitespace-normal hover:bg-brand-soft',
                current === option.value && 'bg-brand-soft font-bold text-brand',
              )}
              onClick={() => choose(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DateFilter({ param, label }: { param: string; label: string }) {
  const { state, actions } = useDataTable();

  function handleChange(next: string) {
    // Chi doi URL khi da go du ngay, neu khong trang tai lai theo tung chu so.
    if (next === '' || ISO_DATE.test(next)) {
      actions.setParams({ [param]: next || null, trang: null });
    }
  }

  return (
    <label className="flex items-center gap-1.5 text-sm">
      {label}
      <DateInput
        className="w-36"
        inputClassName={CONTROL_CLASS}
        value={state.readParam(param) ?? ''}
        onValueChange={handleChange}
      />
    </label>
  );
}

function Columns() {
  const { state } = useDataTable();
  const { open, setOpen, containerRef } = useDismissable();
  const hideable = state.table.getAllLeafColumns().filter((column) => column.getCanHide());

  return (
    <div ref={containerRef} className="relative flex-none">
      <button
        type="button"
        className={BUTTON_CLASS}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((current) => !current)}
      >
        <Columns3 size={16} aria-hidden />
        Cột hiển thị
      </button>
      {open ? (
        <div className="tech-dropdown-in absolute top-full left-0 z-20 mt-1.5 min-w-52 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {hideable.map((column) => (
            <label
              key={column.id}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1 hover:bg-brand-soft"
            >
              <input
                type="checkbox"
                className="accent-brand"
                checked={column.getIsVisible()}
                onChange={column.getToggleVisibilityHandler()}
              />
              {column.columnDef.meta?.label ?? column.id}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ExportResult =
  { ok: true; data: { fileName: string; base64: string } } | { ok: false; message: string };

function Export({ action }: { action: (ids: string[]) => Promise<ExportResult> }) {
  const { state } = useDataTable();
  const [isExporting, startExport] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const selectedCount = state.selectedIds.length;

  function handleClick() {
    setErrorMessage(null);
    startExport(async () => {
      const result = await action(state.selectedIds);
      if (result.ok) downloadFile(result.data);
      else setErrorMessage(result.message);
    });
  }

  return (
    <>
      <button type="button" className={BUTTON_CLASS} disabled={isExporting} onClick={handleClick}>
        <Download size={16} aria-hidden />
        {isExporting
          ? 'Đang xuất...'
          : selectedCount > 0
            ? `Xuất ${NUMBER_FORMAT.format(selectedCount)} dòng đã chọn`
            : 'Xuất Excel'}
      </button>
      {errorMessage ? (
        <p role="alert" className="rounded-md bg-danger-soft px-2.5 py-1.5 text-danger">
          {errorMessage}
        </p>
      ) : null}
    </>
  );
}

function BulkActions({ children }: { children?: ReactNode }) {
  const { state, actions } = useDataTable();
  const selectedCount = state.selectedIds.length;
  if (selectedCount === 0) return null;

  return (
    <div className="tech-reveal mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-tech-emerald/25 bg-tech-mint-soft px-4 py-2">
      <span className="font-bold text-brand">
        Đã chọn {NUMBER_FORMAT.format(selectedCount)} dòng
      </span>
      {children}
      <button type="button" className="font-bold text-brand" onClick={actions.clearSelection}>
        Bỏ chọn
      </button>
    </div>
  );
}

function SortHeader({ label, sortKey }: { label: ReactNode; sortKey: string }) {
  const { state, actions } = useDataTable();
  const isAscending = state.sort === sortKey;
  const isDescending = state.sort === `-${sortKey}`;
  const Icon = isAscending ? ArrowUp : isDescending ? ArrowDown : ChevronsUpDown;

  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-bold"
      onClick={() =>
        actions.setParams({ 'sap-xep': isAscending ? `-${sortKey}` : sortKey, trang: null })
      }
    >
      {label}
      <Icon size={14} aria-hidden />
    </button>
  );
}

/** Nhãn của cột khi hiện dạng thẻ trên điện thoại, lấy meta.label rồi tới tiêu đề dạng chữ. */
function columnLabel(column: { id: string; columnDef: ColumnDef<unknown> }): string {
  const { meta, header } = column.columnDef;
  if (meta?.label) return meta.label;
  return typeof header === 'string' ? header : '';
}

/**
 * Dưới 768 px tiêu đề bảng bị ẩn vì mỗi dòng thành một thẻ, nên chọn tất cả và sắp xếp chuyển lên
 * thanh này.
 */
function CardControls() {
  const { state, actions } = useDataTable();
  const { table } = state;
  const sortId = useId();
  const columns = table.getVisibleLeafColumns();
  const selectable = columns.some((column) => column.id === 'select');
  const sortable = columns.flatMap((column) => {
    const sortKey = column.columnDef.meta?.sortKey;
    const label = columnLabel(column);
    return sortKey && label ? [{ sortKey, label }] : [];
  });
  if (!selectable && sortable.length === 0) return null;

  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 @4xl:hidden">
      {selectable ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={table.getIsAllPageRowsSelected()}
            ref={(element) => {
              if (element) element.indeterminate = table.getIsSomePageRowsSelected();
            }}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
          Chọn tất cả trong trang
        </label>
      ) : null}
      {sortable.length > 0 ? (
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <label htmlFor={sortId} className="flex-none text-text-muted">
            Sắp xếp
          </label>
          <select
            id={sortId}
            className={cn(CONTROL_CLASS, 'w-52')}
            value={state.sort ?? ''}
            onChange={(event) =>
              actions.setParams({ 'sap-xep': event.target.value || null, trang: null })
            }
          >
            <option value="">Mặc định</option>
            {sortable.map(({ sortKey, label }) => [
              <option key={sortKey} value={sortKey}>
                {`${label}, tăng dần`}
              </option>,
              <option key={`-${sortKey}`} value={`-${sortKey}`}>
                {`${label}, giảm dần`}
              </option>,
            ])}
          </select>
        </div>
      ) : null}
    </div>
  );
}

function ariaSort(current: string | null, sortKey: string | undefined) {
  if (!sortKey) return undefined;
  if (current === sortKey) return 'ascending' as const;
  if (current === `-${sortKey}`) return 'descending' as const;
  return 'none' as const;
}

function Body({
  emptyMessage,
  emptyHint,
  emptyAction,
}: {
  emptyMessage: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
}) {
  const { state, actions } = useDataTable();
  const searchParams = useSearchParams();
  const { table } = state;
  const rows = table.getRowModel().rows;
  const activeFilterKeys = [...searchParams.keys()].filter(
    (key) => key !== 'tab' && key !== 'trang' && key !== 'sap-xep',
  );
  const hasActiveFilters = activeFilterKeys.length > 0;

  function handleClearFilters() {
    const updates: ParamUpdates = { trang: null };
    for (const key of activeFilterKeys) updates[key] = null;
    actions.setParams(updates, 'replace');
  }

  return (
    <div
      className={cn(
        'tech-panel tech-reveal @container mt-4 overflow-x-auto rounded-2xl transition-opacity @max-4xl:border-0 @max-4xl:bg-transparent @max-4xl:shadow-none',
        state.isPending && 'opacity-60',
      )}
      aria-busy={state.isPending}
    >
      {rows.length > 0 ? <CardControls /> : null}
      {/* Khung bảng hẹp thì mỗi dòng thành một thẻ nhãn và giá trị để không phải vuốt ngang. */}
      <table className="w-full border-collapse @max-4xl:block">
        <thead className="bg-tech-tint/85 @max-4xl:hidden">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const { meta } = header.column.columnDef;
                const content = flexRender(header.column.columnDef.header, header.getContext());
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={ariaSort(state.sort, meta?.sortKey)}
                    className={cn(
                      'border-b border-border px-3.5 py-3 text-left text-xs font-bold tracking-wide whitespace-nowrap text-brand uppercase',
                      meta?.className,
                    )}
                  >
                    {meta?.sortKey ? (
                      <SortHeader label={content} sortKey={meta.sortKey} />
                    ) : (
                      content
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="@max-4xl:flex @max-4xl:flex-col @max-4xl:gap-3">
          {rows.length === 0
            ? null
            : rows.map((row) => (
                <tr
                  key={row.id}
                  className="@max-4xl:tech-card transition-colors hover:bg-tech-mint-soft/40 @max-4xl:block @max-4xl:rounded-2xl @max-4xl:px-4 @max-4xl:py-2"
                >
                  {row.getVisibleCells().map((cell) => {
                    const label = columnLabel(cell.column);
                    const metaClass = cell.column.columnDef.meta?.className?.replace(
                      PHONE_ONLY_HIDDEN,
                      ' ',
                    );
                    const cardDisplay = HIDDEN_WHEN_NARROW.test(metaClass ?? '')
                      ? null
                      : label
                        ? '@max-4xl:grid @max-4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @max-4xl:items-baseline @max-4xl:gap-x-3'
                        : '@max-4xl:block';
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          'border-b border-border/60 px-3.5 py-3 whitespace-nowrap',
                          '@max-4xl:max-w-none @max-4xl:min-w-0 @max-4xl:px-0 @max-4xl:py-1.5 @max-4xl:text-left @max-4xl:break-words @max-4xl:whitespace-normal @max-4xl:last:border-b-0',
                          cardDisplay,
                          metaClass,
                        )}
                      >
                        {label ? (
                          <span className="text-xs font-bold text-text-muted @4xl:hidden">
                            {label}
                          </span>
                        ) : null}
                        <div className="min-w-0">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
        </tbody>
      </table>
      {/* Câu báo trống nằm ngoài vùng cuộn ngang để luôn đọc được trên điện thoại. */}
      {rows.length === 0 ? (
        <div className="sticky left-0 flex w-full flex-col items-center gap-2.5 px-4 py-12 text-center text-text-muted">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-tech-mint-soft text-brand shadow-xs">
            <Inbox size={28} aria-hidden />
          </div>
          <p className="max-w-md text-base font-bold text-text">{emptyMessage}</p>
          {emptyHint ? (
            <p className="max-w-md text-sm">{emptyHint}</p>
          ) : hasActiveFilters ? (
            <p className="max-w-md text-sm">
              Thử bỏ bớt điều kiện tìm kiếm hoặc bộ lọc đang bật để xem thêm kết quả.
            </p>
          ) : null}
          {hasActiveFilters || emptyAction ? (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters ? (
                <button type="button" className={BUTTON_CLASS} onClick={handleClearFilters}>
                  Xoá bộ lọc
                </button>
              ) : null}
              {emptyAction}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Pagination({ itemLabel }: { itemLabel: string }) {
  const { state, actions, meta } = useDataTable();
  const lastPage = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.page * meta.pageSize, meta.total);
  const goTo = (page: number) => actions.setParams({ trang: page > 1 ? String(page) : null });
  const canGoBack = meta.page > 1;
  const canGoForward = meta.page < lastPage;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
      <span>
        Hiển thị <strong className="text-text">{NUMBER_FORMAT.format(from)}</strong> -{' '}
        <strong className="text-text">{NUMBER_FORMAT.format(to)}</strong> trên{' '}
        <strong className="text-text">{NUMBER_FORMAT.format(meta.total)}</strong> {itemLabel}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="tech-btn-outline inline-flex h-8.5 items-center rounded-full px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canGoBack || state.isPending}
          onClick={() => goTo(meta.page - 1)}
        >
          Trang trước
        </button>
        <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-text ring-1 ring-border">
          Trang {NUMBER_FORMAT.format(meta.page)} / {NUMBER_FORMAT.format(lastPage)}
        </span>
        <button
          type="button"
          className="tech-btn-outline inline-flex h-8.5 items-center rounded-full px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!canGoForward || state.isPending}
          onClick={() => goTo(meta.page + 1)}
        >
          Trang sau
        </button>
      </div>
    </div>
  );
}

export function selectionColumn<TData>(): ColumnDef<TData> {
  return {
    id: 'select',
    enableHiding: false,
    meta: { className: 'w-9' },
    header: ({ table }) => (
      <input
        type="checkbox"
        className="accent-brand"
        aria-label="Chọn tất cả dòng trong trang"
        checked={table.getIsAllPageRowsSelected()}
        ref={(element) => {
          if (element) element.indeterminate = table.getIsSomePageRowsSelected();
        }}
        onChange={table.getToggleAllPageRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        className="accent-brand"
        aria-label="Chọn dòng"
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  };
}

export const DataTable = {
  Root,
  Toolbar,
  Search,
  Filters,
  SelectFilter,
  MenuFilter,
  DateFilter,
  Columns,
  Export,
  BulkActions,
  Body,
  Pagination,
};
