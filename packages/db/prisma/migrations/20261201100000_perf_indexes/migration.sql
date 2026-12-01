-- D5 (01/12/2026): bo sung chi muc cho cac truy van nong cua API app, Dashboard va job nen worker.
-- Chi tao chi muc, khong sua hay xoa du lieu.

CREATE INDEX IF NOT EXISTS "user_roles_role_id_idx" ON "user_roles"("role_id");

CREATE INDEX IF NOT EXISTS "mobile_refresh_tokens_device_id_idx" ON "mobile_refresh_tokens"("device_id");
CREATE INDEX IF NOT EXISTS "mobile_refresh_tokens_expires_at_idx" ON "mobile_refresh_tokens"("expires_at");

-- Job daily-visit-stats (15 phut/lan) tim ngay co check-in moi hoac vua cap nhat.
CREATE INDEX IF NOT EXISTS "check_ins_updated_at_idx" ON "check_ins"("updated_at" DESC);

-- Job address-sweep (10 phut/lan) chi quet cac check-in con thieu dia chi.
CREATE INDEX IF NOT EXISTS "check_ins_missing_address_idx"
  ON "check_ins"("captured_at" DESC)
  WHERE "address" IS NULL;

-- Job data-retention (02:00 moi dem) xoa phien ghi hanh trinh qua 45 ngay.
CREATE INDEX IF NOT EXISTS "track_sessions_started_at_idx" ON "track_sessions"("started_at");

-- API app tim dai ly gan toi theo o toa do (lat, lng) tren danh muc 15.800+ dai ly.
CREATE INDEX IF NOT EXISTS "dealers_status_lat_lng_idx" ON "dealers"("status", "lat", "lng");
