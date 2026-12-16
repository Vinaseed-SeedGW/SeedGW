type DataTableSkeletonProps = {
  columns: number;
  rows: number;
};

export function DataTableSkeleton({ columns, rows }: DataTableSkeletonProps) {
  return (
    <div role="status" aria-busy="true" className="mt-4 grid gap-4">
      <span className="sr-only">Đang tải dữ liệu</span>
      <div className="tech-glass-surface flex flex-wrap gap-2.5 rounded-2xl p-3">
        <div className="tech-shimmer h-9.5 w-72 max-w-full rounded-xl" />
        <div className="tech-shimmer h-9.5 w-36 rounded-xl" />
        <div className="tech-shimmer h-9.5 w-36 rounded-xl" />
      </div>
      <div className="tech-panel overflow-hidden rounded-2xl" aria-hidden>
        <div className="h-11 bg-tech-tint/85" />
        <div className="space-y-3 p-4">
          {Array.from({ length: rows }, (_, row) => (
            <div
              key={row}
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: columns }, (_, column) => (
                <div key={column} className="tech-shimmer h-5 rounded-md" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
