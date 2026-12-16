-- Hướng dẫn tương tác chỉ tự hiện lần đầu cho mỗi tài khoản (16/12/2026). Chỉ thêm bảng.

-- CreateTable
CREATE TABLE "guide_views" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "guide_id" TEXT NOT NULL,
    "seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guide_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "guide_views_user_id_guide_id_key" ON "guide_views"("user_id", "guide_id");

-- AddForeignKey
ALTER TABLE "guide_views" ADD CONSTRAINT "guide_views_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
