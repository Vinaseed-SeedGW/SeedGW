'use client';

import { useMemo, useState, useTransition, type ChangeEvent } from 'react';
import {
  MAX_POINT_IMPORT_BYTES,
  MAX_POINT_IMPORT_ROWS,
  type PointImportPreview,
  type PointImportPreviewRow,
} from '@seedgw/contracts/dealers';
import { formatNumber } from '@seedgw/contracts/format';
import { downloadFile } from '@seedgw/ui/download-file';
import {
  commitPointImportAction,
  downloadPointImportTemplateAction,
  previewPointImportAction,
} from '@/server/actions/dealers';

type WizardStep =
  | { name: 'select' }
  | { name: 'preview'; file: File; preview: PointImportPreview }
  | { name: 'done'; created: number; skipped: number };

const OUTLINE_BUTTON =
  'inline-flex h-9.5 cursor-pointer items-center rounded-md border border-brand bg-surface px-4 font-bold text-brand hover:bg-brand-soft';
const PRIMARY_BUTTON =
  'h-9.5 rounded-md bg-brand px-4 font-bold text-primary-foreground hover:bg-brand-hover disabled:opacity-70';
const CELL_CLASS = 'border-b border-border px-2.5 py-1.5 align-top';
const HEADERS = ['Dòng', 'Tên điểm', 'Địa chỉ', 'Tỉnh, thành phố', 'Toạ độ', 'Kết quả'];
// Bảng xem trước chỉ hiện chừng này dòng đầu (dòng lỗi lên trước) để trang không nặng.
const PREVIEW_LIMIT = 300;

function PreviewTable({ rows }: { rows: PointImportPreviewRow[] }) {
  return (
    <div className="mt-3 max-h-[60vh] overflow-auto rounded-md border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {HEADERS.map((header) => (
              <th
                key={header}
                className={`${CELL_CLASS} sticky top-0 bg-surface font-bold whitespace-nowrap`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.rowNumber}
              className={row.errors.length > 0 ? 'bg-danger-soft' : undefined}
            >
              <td className={CELL_CLASS}>{row.rowNumber}</td>
              <td className={CELL_CLASS}>{row.name}</td>
              <td className={`${CELL_CLASS} min-w-48`}>{row.address}</td>
              <td className={CELL_CLASS}>{row.provinceName ?? ''}</td>
              <td className={`${CELL_CLASS} whitespace-nowrap`}>
                {row.lat !== null && row.lng !== null ? `${row.lat}, ${row.lng}` : 'Chưa có'}
              </td>
              <td className={`${CELL_CLASS} min-w-48`}>
                {row.errors.length > 0 ? (
                  <span className="text-danger">{row.errors.join('. ')}</span>
                ) : row.duplicate ? (
                  <span className="text-text-muted">Bỏ qua, đã có điểm cùng tên và địa chỉ</span>
                ) : (
                  <span className="font-bold text-brand">Sẽ thêm</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A11: nhập Điểm check-in từ Excel (tên, địa chỉ, tỉnh, toạ độ), xem trước rồi mới ghi. */
export function PointImportWizard() {
  const [step, setStep] = useState<WizardStep>({ name: 'select' });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const shownRows = useMemo(() => {
    if (step.name !== 'preview') return [];
    const rank = (row: PointImportPreviewRow) =>
      row.errors.length > 0 ? 0 : row.duplicate ? 2 : 1;
    return [...step.preview.rows]
      .sort((a, b) => rank(a) - rank(b) || a.rowNumber - b.rowNumber)
      .slice(0, PREVIEW_LIMIT);
  }, [step]);

  function downloadTemplate() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await downloadPointImportTemplateAction();
      if (result.ok) downloadFile(result.data);
      else setErrorMessage(result.message);
    });
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setErrorMessage(null);
    if (file.size > MAX_POINT_IMPORT_BYTES) {
      setErrorMessage('File quá lớn, tối đa 5 MB');
      return;
    }
    const formData = new FormData();
    formData.set('file', file);
    startTransition(async () => {
      const result = await previewPointImportAction(formData);
      if (result.ok) setStep({ name: 'preview', file, preview: result.data });
      else setErrorMessage(result.message);
    });
  }

  function commit(file: File) {
    setErrorMessage(null);
    const formData = new FormData();
    formData.set('file', file);
    startTransition(async () => {
      const result = await commitPointImportAction(formData);
      if (result.ok) setStep({ name: 'done', ...result.data });
      else setErrorMessage(result.message);
    });
  }

  return (
    <>
      {step.name === 'done' ? (
        <div className="mt-4 rounded-md border border-border bg-surface p-4">
          <p className="text-lg font-bold text-brand">
            Đã thêm {formatNumber(step.created)} điểm check-in
            {step.skipped > 0 ? `, bỏ qua ${formatNumber(step.skipped)} dòng trùng` : ''}
          </p>
          <button
            type="button"
            className={`${OUTLINE_BUTTON} mt-4`}
            onClick={() => setStep({ name: 'select' })}
          >
            Nhập file khác
          </button>
        </div>
      ) : (
        <>
          <p className="mt-2 max-w-3xl text-text-muted">
            File gồm 5 cột: Tên điểm, Địa chỉ, Tỉnh, thành phố, Vĩ độ, Kinh độ. Tỉnh và toạ độ có
            thể để trống; điểm chưa có toạ độ sẽ được lấy toạ độ ước lượng từ địa chỉ. Dòng trùng
            tên và địa chỉ với điểm có sẵn được bỏ qua. Mỗi lần tối đa{' '}
            {formatNumber(MAX_POINT_IMPORT_ROWS)} dòng, chưa ghi gì cho tới khi bạn xác nhận.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={OUTLINE_BUTTON}
              disabled={isPending}
              onClick={downloadTemplate}
            >
              Tải file mẫu
            </button>
            <label className={OUTLINE_BUTTON}>
              {step.name === 'preview' ? 'Chọn file khác' : 'Chọn file Excel'}
              <input
                type="file"
                accept=".xlsx"
                className="sr-only"
                disabled={isPending}
                onChange={handleFile}
              />
            </label>
            {isPending ? <span className="text-text-muted">Đang xử lý...</span> : null}
          </div>
        </>
      )}

      {errorMessage ? (
        <p role="alert" className="mt-3 rounded-md bg-danger-soft px-2.5 py-2 text-danger">
          {errorMessage}
        </p>
      ) : null}

      {step.name === 'preview' ? (
        <section className="mt-5">
          <h2 className="text-lg font-bold">Xem trước {step.file.name}</h2>
          <p className="mt-1">
            {formatNumber(step.preview.newCount)} điểm sẽ thêm,{' '}
            {formatNumber(step.preview.duplicateCount)} dòng trùng bỏ qua,{' '}
            {formatNumber(step.preview.errorCount)} dòng lỗi.
            {step.preview.errorCount > 0
              ? ' Vui lòng sửa file và chọn lại, chỉ ghi khi không còn dòng lỗi.'
              : ''}
          </p>
          {step.preview.rows.length > PREVIEW_LIMIT ? (
            <p className="mt-1 text-sm text-text-muted">
              Bảng chỉ hiện {PREVIEW_LIMIT} dòng đầu, dòng lỗi lên trước.
            </p>
          ) : null}
          <PreviewTable rows={shownRows} />
          <div className="mt-4">
            <button
              type="button"
              className={PRIMARY_BUTTON}
              disabled={isPending || step.preview.errorCount > 0 || step.preview.newCount === 0}
              onClick={() => commit(step.file)}
            >
              Thêm {formatNumber(step.preview.newCount)} điểm
            </button>
          </div>
        </section>
      ) : null}
    </>
  );
}
