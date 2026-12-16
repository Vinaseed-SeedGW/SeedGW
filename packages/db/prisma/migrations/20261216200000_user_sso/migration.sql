-- Đăng nhập một lần qua VNS-SSO (16/12/2026). Chỉ thêm cột, không đổi dữ liệu.

-- AlterTable
ALTER TABLE "users" ADD COLUMN "sso_subject" TEXT,
ADD COLUMN "sso_username" TEXT,
ADD COLUMN "sso_linked_at" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "users_sso_subject_key" ON "users"("sso_subject");
