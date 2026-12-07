-- A11 (07/12/2026): đại lý và khách hàng gộp thành Điểm check-in. Chỉ thêm cột, không xoá dữ liệu.

-- CreateEnum
CREATE TYPE "dealer_coord_source" AS ENUM ('CHECK_IN', 'GEOCODED', 'MANUAL');

-- AlterTable
ALTER TABLE "dealers" ADD COLUMN     "coord_source" "dealer_coord_source",
ADD COLUMN     "geocode_attempted_at" TIMESTAMP(3),
ADD COLUMN     "from_customer_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "dealers_from_customer_id_key" ON "dealers"("from_customer_id");

-- Toạ độ có sẵn: có đề xuất toạ độ đã duyệt thì lấy từ check-in, còn lại là nhập tay.
UPDATE "dealers" d SET "coord_source" = CASE
  WHEN EXISTS (
    SELECT 1 FROM "dealer_location_proposals" p WHERE p."dealer_id" = d."id" AND p."status" = 'APPROVED'
  ) THEN 'CHECK_IN'::"dealer_coord_source"
  ELSE 'MANUAL'::"dealer_coord_source" END
WHERE d."lat" IS NOT NULL AND d."lng" IS NOT NULL;

-- Mỗi khách hàng thành một điểm, giữ liên kết qua from_customer_id; bảng customers giữ nguyên.
INSERT INTO "dealers" (
  "id", "name", "level", "address", "province_name", "lat", "lng", "located_at", "coord_source",
  "status", "last_visited_at", "from_customer_id", "created_at", "updated_at"
)
SELECT gen_random_uuid(), c."name", 3, c."address", c."province_name", c."lat", c."lng",
  CASE WHEN c."lat" IS NOT NULL THEN c."updated_at" END,
  CASE WHEN c."lat" IS NOT NULL AND c."lng" IS NOT NULL THEN 'CHECK_IN'::"dealer_coord_source" END,
  CASE c."status" WHEN 'ACTIVE' THEN 'ACTIVE'::"dealer_status" ELSE 'INACTIVE'::"dealer_status" END,
  c."last_visited_at", c."id", c."created_at", now()
FROM "customers" c
WHERE NOT EXISTS (SELECT 1 FROM "dealers" d WHERE d."from_customer_id" = c."id");

-- Lượt check-in loại Khách hàng chuyển sang điểm tương ứng; customer_id giữ nguyên để đối chiếu.
UPDATE "check_ins" ci SET "dealer_id" = d."id", "place_kind" = 'DEALER'
FROM "dealers" d
WHERE ci."place_kind" = 'CUSTOMER' AND d."from_customer_id" = ci."customer_id";
