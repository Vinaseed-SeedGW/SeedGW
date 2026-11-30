-- Mở rộng chỉ tiêu tháng (30/11/2026): thêm Số ngày đi thị trường trong tháng và Tỉ lệ hoàn thành tuyến (%).
-- Chỉ thêm cột có giá trị mặc định 0 hoặc nullable, giữ nguyên toàn bộ dữ liệu cũ.

ALTER TABLE "monthly_sales_targets"
  ADD COLUMN "field_days_target" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "route_completion_target" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "approved_field_days" INTEGER,
  ADD COLUMN "approved_route_completion" INTEGER;

ALTER TABLE "assigned_sales_targets"
  ADD COLUMN "field_days_target" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "route_completion_target" INTEGER NOT NULL DEFAULT 0;
