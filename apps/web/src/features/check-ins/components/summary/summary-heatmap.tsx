import {
  HEATMAP_HOURS,
  HEATMAP_WEEKDAY_LABEL,
  HEATMAP_WEEKDAYS,
  type HeatmapCell,
} from '@seedgw/contracts/check-in-summary';
import { formatNumber } from '@seedgw/contracts/format';

const CELL = 28;
const GAP = 3;
const LEFT = 44;
const TOP = 20;
// Bậc màu từ nhạt tới đậm, chỉ dùng token xanh (BRAND.md).
const LEVELS = [
  'var(--vs-green-20)',
  'var(--vs-green-40)',
  'var(--vs-green-60)',
  'var(--vs-green-80)',
  'var(--brand)',
];

function levelColor(visits: number, max: number): string {
  if (visits === 0 || max === 0) return 'var(--surface-subtle)';
  const index = Math.min(LEVELS.length - 1, Math.ceil((visits / max) * LEVELS.length) - 1);
  return LEVELS[index] ?? 'var(--brand)';
}

/**
 * Lưới nhiệt giờ và thứ, tự vẽ bằng SVG (không thêm thư viện). Ô hiện dần theo đường chéo ở lần mở đầu; ở màn
 * hẹp khung cuộn ngang riêng, trang không cuộn ngang.
 */
export function SummaryHeatmap({ cells }: { cells: HeatmapCell[] }) {
  const max = Math.max(0, ...cells.map((cell) => cell.visits));
  const width = LEFT + HEATMAP_HOURS.length * (CELL + GAP);
  const height = TOP + HEATMAP_WEEKDAYS.length * (CELL + GAP);
  if (max === 0) {
    return (
      <p className="text-text-muted">
        Chưa có lượt check-in nào từ thứ Hai tới thứ Bảy, 6 tới 20 giờ.
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full max-w-[720px]"
          style={{ minWidth: width }}
          role="img"
          aria-label={`Lưới nhiệt lượt check-in theo thứ và giờ, ô đậm nhất ${formatNumber(max)} lượt`}
        >
          {HEATMAP_HOURS.map((hour, column) => (
            <text
              key={hour}
              x={LEFT + column * (CELL + GAP) + CELL / 2}
              y={12}
              textAnchor="middle"
              fontSize={11}
              style={{ fill: 'var(--text-muted)' }}
            >
              {hour}h
            </text>
          ))}
          {HEATMAP_WEEKDAYS.map((weekday, row) => (
            <text
              key={weekday}
              x={0}
              y={TOP + row * (CELL + GAP) + CELL / 2 + 4}
              fontSize={11}
              style={{ fill: 'var(--text-muted)' }}
            >
              {HEATMAP_WEEKDAY_LABEL[weekday]}
            </text>
          ))}
          {cells.map((cell) => {
            const row = HEATMAP_WEEKDAYS.indexOf(cell.weekday as (typeof HEATMAP_WEEKDAYS)[number]);
            const column = HEATMAP_HOURS.indexOf(cell.hour);
            return (
              <rect
                key={`${cell.weekday}-${cell.hour}`}
                x={LEFT + column * (CELL + GAP)}
                y={TOP + row * (CELL + GAP)}
                width={CELL}
                height={CELL}
                rx={4}
                className="tech-cell-in"
                style={{
                  fill: levelColor(cell.visits, max),
                  ['--cell-delay' as string]: `${(row + column) * 18}ms`,
                }}
              >
                <title>
                  {`${HEATMAP_WEEKDAY_LABEL[cell.weekday] ?? ''}, ${cell.hour} tới ${cell.hour + 1} giờ: ${formatNumber(cell.visits)} lượt`}
                </title>
              </rect>
            );
          })}
        </svg>
      </div>
      <div className="flex items-center gap-1.5 text-sm text-text-muted">
        Ít
        {LEVELS.map((color) => (
          <span
            key={color}
            className="size-3 rounded-sm"
            style={{ background: color }}
            aria-hidden
          />
        ))}
        Nhiều
      </div>
    </div>
  );
}
