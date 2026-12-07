import 'server-only';
import {
  coordinate,
  MAX_POINT_IMPORT_ROWS,
  POINT_IMPORT_HEADERS,
  type PointImportPreview,
  type PointImportPreviewRow,
  type PointImportResult,
} from '@seedgw/contracts/dealers';
import { PROVINCES, type ProvinceName } from '@seedgw/contracts/provinces';
import { normalizeSearchText } from '@seedgw/contracts/text';
import { db } from '@seedgw/db/client';
import { DomainError } from './domain-error';
import { buildWorkbookBase64, readFirstSheet, type ExcelColumn } from './excel';

// A11 (07/12/2026): nhập Điểm check-in từ Excel, chỉ tên, địa chỉ, tỉnh, toạ độ. Trùng tên và địa chỉ với điểm có
// sẵn (không phân biệt hoa thường, có dấu hay không) thì bỏ qua, nên nhập lại cùng file không tạo trùng.

const LAT = coordinate(90, 'Vĩ độ từ -90 đến 90');
const LNG = coordinate(180, 'Kinh độ từ -180 đến 180');
const PROVINCE_BY_KEY = new Map<string, ProvinceName>(
  PROVINCES.flatMap((name) => {
    const short = name.replace(/^(Tỉnh|Thành phố) /, '');
    return [
      [normalizeSearchText(name), name],
      [normalizeSearchText(short), name],
    ];
  }),
);

const pairKey = (name: string, address: string) =>
  `${normalizeSearchText(name)}\n${normalizeSearchText(address)}`;

function parseRow(rowNumber: number, cells: string[]): PointImportPreviewRow {
  const [name = '', address = '', province = '', latText = '', lngText = ''] = cells.map((cell) =>
    cell.trim(),
  );
  const errors: string[] = [];
  if (name.length < 2) errors.push('Thiếu tên điểm');
  if (name.length > 200) errors.push('Tên điểm quá 200 ký tự');
  if (!address) errors.push('Thiếu địa chỉ');
  if (address.length > 300) errors.push('Địa chỉ quá 300 ký tự');
  const provinceName = province
    ? (PROVINCE_BY_KEY.get(normalizeSearchText(province)) ?? null)
    : null;
  if (province && !provinceName)
    errors.push(`Không có tỉnh "${province}" trong 34 tỉnh, thành phố`);
  const lat = LAT.safeParse(latText);
  const lng = LNG.safeParse(lngText);
  if (!lat.success) errors.push('Vĩ độ không đúng dạng, ví dụ 21.0285');
  if (!lng.success) errors.push('Kinh độ không đúng dạng, ví dụ 105.8542');
  const latValue = lat.success ? lat.data : null;
  const lngValue = lng.success ? lng.data : null;
  if (lat.success && lng.success && (latValue === null) !== (lngValue === null)) {
    errors.push('Nhập đủ cả vĩ độ và kinh độ, hoặc để trống cả hai');
  }
  return {
    rowNumber,
    name,
    address,
    provinceName,
    lat: latValue,
    lng: lngValue,
    errors,
    duplicate: false,
  };
}

/** Đọc file, kiểm từng dòng và đánh dấu dòng trùng điểm có sẵn hoặc trùng dòng trước trong file. */
export async function previewPointImport(data: ArrayBuffer): Promise<PointImportPreview> {
  const sheet = await readFirstSheet(data, POINT_IMPORT_HEADERS.length);
  if (!sheet) throw new DomainError('VALIDATION', 'Không đọc được file, hãy lưu lại dạng .xlsx');
  // Dòng đầu là tiêu đề của file mẫu.
  const body = sheet.filter((row) => row.rowNumber > 1);
  if (body.length === 0) throw new DomainError('VALIDATION', 'File chưa có dòng nào');
  if (body.length > MAX_POINT_IMPORT_ROWS) {
    throw new DomainError('VALIDATION', `Mỗi lần nhập tối đa ${MAX_POINT_IMPORT_ROWS} dòng`);
  }
  const rows = body.map((row) => parseRow(row.rowNumber, row.cells));

  const names = [...new Set(rows.map((row) => row.name).filter(Boolean))];
  const existing = await db.dealer.findMany({
    where: { name: { in: names, mode: 'insensitive' } },
    select: { name: true, address: true },
  });
  const seen = new Set(existing.map((row) => pairKey(row.name, row.address)));
  for (const row of rows) {
    if (row.errors.length > 0) continue;
    const key = pairKey(row.name, row.address);
    row.duplicate = seen.has(key);
    seen.add(key);
  }
  return {
    rows,
    newCount: rows.filter((row) => row.errors.length === 0 && !row.duplicate).length,
    duplicateCount: rows.filter((row) => row.duplicate).length,
    errorCount: rows.filter((row) => row.errors.length > 0).length,
  };
}

/** Ghi các dòng mới. Đọc lại file ở máy chủ, không tin dữ liệu xem trước; còn dòng lỗi thì không ghi gì. */
export async function commitPointImport(data: ArrayBuffer): Promise<PointImportResult> {
  const preview = await previewPointImport(data);
  if (preview.errorCount > 0) {
    throw new DomainError('VALIDATION', 'File còn dòng lỗi, sửa rồi chọn lại file');
  }
  const fresh = preview.rows.filter((row) => !row.duplicate);
  const now = new Date();
  const result = await db.dealer.createMany({
    data: fresh.map((row) => ({
      name: row.name,
      address: row.address,
      provinceName: row.provinceName,
      // Cấp không còn dùng (A11), cột bắt buộc nên ghi mặc định.
      level: 3,
      lat: row.lat,
      lng: row.lng,
      ...(row.lat !== null ? { coordSource: 'MANUAL' as const, locatedAt: now } : {}),
    })),
  });
  return { created: result.count, skipped: preview.duplicateCount };
}

type TemplateRow = { name: string; address: string; province: string; lat: string; lng: string };

const TEMPLATE_COLUMNS: ExcelColumn<TemplateRow>[] = [
  { header: POINT_IMPORT_HEADERS[0], width: 34, value: (r) => r.name },
  { header: POINT_IMPORT_HEADERS[1], width: 48, value: (r) => r.address },
  { header: POINT_IMPORT_HEADERS[2], width: 24, value: (r) => r.province },
  { header: POINT_IMPORT_HEADERS[3], width: 12, value: (r) => r.lat, numberFormat: '@' },
  { header: POINT_IMPORT_HEADERS[4], width: 12, value: (r) => r.lng, numberFormat: '@' },
];

/** File mẫu chỉ có dòng tiêu đề. */
export function buildPointImportTemplate(): Promise<string> {
  return buildWorkbookBase64('Điểm check-in', TEMPLATE_COLUMNS, []);
}
