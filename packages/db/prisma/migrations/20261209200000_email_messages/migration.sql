-- A12: nhật ký email báo lỗi. Chỉ thêm bảng, không đụng dữ liệu cũ.
CREATE TABLE "email_messages" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "ref_code" TEXT,
    "recipients" TEXT[],
    "subject" TEXT NOT NULL DEFAULT '',
    "idempotency_key" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "error" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_messages_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_messages_idempotency_key_key" ON "email_messages"("idempotency_key");
CREATE INDEX "email_messages_created_at_idx" ON "email_messages"("created_at" DESC);
CREATE INDEX "email_messages_status_created_at_idx" ON "email_messages"("status", "created_at");
