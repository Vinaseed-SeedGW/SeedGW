import { FormPage } from '@seedgw/ui/form-page';
import { getDealerCreateFormData } from '@/server/queries/dealer-proposals';
import { DealerCreateForm } from './dealer-create-form';

/** Trang Thêm điểm check-in (26/11/2026, A11). Trang gọi kiểm quyền trước. */
export async function DealerCreatePage({ basePath }: { basePath: string }) {
  const data = await getDealerCreateFormData();
  return (
    <FormPage title="Thêm điểm check-in">
      {data.mode === 'APPROVAL' ? (
        <DealerCreateForm
          basePath={basePath}
          mapTiles={data.mapTiles}
          note={
            data.approverName
              ? `Điểm được tạo sau khi ${data.approverName} duyệt.`
              : 'Đơn vị của bạn chưa có người duyệt, Quản trị hệ thống sẽ duyệt thay.'
          }
          submitLabel="Gửi đề xuất"
        />
      ) : (
        <DealerCreateForm
          basePath={basePath}
          mapTiles={data.mapTiles}
          note="Điểm được tạo ngay. Cùng tên và cách dưới 100 m một điểm có sẵn thì không tạo mới mà mở điểm đó."
          submitLabel="Thêm điểm"
        />
      )}
    </FormPage>
  );
}
