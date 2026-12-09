-- A12 (09/12/2026, quyết định 37): một nhân viên có một hoặc nhiều Quản lý, Quản lý thấy nhiều tầng.
-- Chỉ thêm bảng, giữ cột users.manager_id (Quản lý đầu tiên) để quay lại được.

-- CreateTable
CREATE TABLE "user_managers" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "manager_id" UUID NOT NULL,
    "assigned_by_id" UUID,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_managers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_managers_manager_id_idx" ON "user_managers"("manager_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_managers_user_id_manager_id_key" ON "user_managers"("user_id", "manager_id");

-- AddForeignKey
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Không ai tự quản lý chính mình.
ALTER TABLE "user_managers" ADD CONSTRAINT "user_managers_not_self" CHECK ("user_id" <> "manager_id");

-- Chép các cặp Quản lý trực tiếp đang có.
INSERT INTO "user_managers" ("id", "user_id", "manager_id", "assigned_at")
SELECT gen_random_uuid(), u."id", u."manager_id", u."updated_at"
FROM "users" u
WHERE u."manager_id" IS NOT NULL AND u."manager_id" <> u."id"
ON CONFLICT DO NOTHING;

-- Quyền theo vai trò mới (ROLE_PRESETS trong @seedgw/contracts/access). Bỏ quyền tuyến, chỉ tiêu, phê duyệt,
-- khách hàng, sửa điểm; không xoá vai trò, quyền, tài khoản.

DELETE FROM "_role_permissions" rp
USING "roles" r, "permissions" p
WHERE rp."B" = r."id" AND rp."A" = p."id" AND r."code" = 'operations'
  AND p."code" NOT IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read', 'support.request.manage', 'admin.user.read', 'admin.user.manage', 'admin.user.export', 'admin.dealer-location.approve', 'admin.dealer-proposal.approve');

INSERT INTO "_role_permissions" ("A", "B")
SELECT p."id", r."id" FROM "permissions" p CROSS JOIN "roles" r
WHERE r."code" = 'operations' AND p."code" IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read', 'support.request.manage', 'admin.user.read', 'admin.user.manage', 'admin.user.export', 'admin.dealer-location.approve', 'admin.dealer-proposal.approve')
ON CONFLICT DO NOTHING;

DELETE FROM "_role_permissions" rp
USING "roles" r, "permissions" p
WHERE rp."B" = r."id" AND rp."A" = p."id" AND r."code" = 'unit-leader'
  AND p."code" NOT IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read');

INSERT INTO "_role_permissions" ("A", "B")
SELECT p."id", r."id" FROM "permissions" p CROSS JOIN "roles" r
WHERE r."code" = 'unit-leader' AND p."code" IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read')
ON CONFLICT DO NOTHING;

DELETE FROM "_role_permissions" rp
USING "roles" r, "permissions" p
WHERE rp."B" = r."id" AND rp."A" = p."id" AND r."code" = 'manager'
  AND p."code" NOT IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read');

INSERT INTO "_role_permissions" ("A", "B")
SELECT p."id", r."id" FROM "permissions" p CROSS JOIN "roles" r
WHERE r."code" = 'manager' AND p."code" IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create', 'sales.dashboard.read', 'sales.report.read')
ON CONFLICT DO NOTHING;

DELETE FROM "_role_permissions" rp
USING "roles" r, "permissions" p
WHERE rp."B" = r."id" AND rp."A" = p."id" AND r."code" = 'staff'
  AND p."code" NOT IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create');

INSERT INTO "_role_permissions" ("A", "B")
SELECT p."id", r."id" FROM "permissions" p CROSS JOIN "roles" r
WHERE r."code" = 'staff' AND p."code" IN ('sales.check-in.read', 'sales.check-in.create', 'sales.dealer.propose', 'support.request.create')
ON CONFLICT DO NOTHING;
