import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import type { LocationObject } from 'expo-location';
import { newId } from '../api/session';
import { LOCATION_CONSENT_VERSION } from '@seedgw/contracts/consents';
import {
  DEFAULT_TRACKING_SETTINGS,
  mobileTrackingSettings,
  trackFilterOf,
  type MobileTrackingSettings,
} from '@seedgw/contracts/tracking-settings';
import {
  filterTrack,
  segmentOf,
  type FilteredTrack,
  type RawPoint,
} from '@seedgw/contracts/track-distance';

// Bản thử R3: dữ liệu chỉ nằm trên máy để đo GPS, pin và vết đứt. Đồng bộ lên máy chủ làm ở M3, M12.
const DB_NAME = 'seedgw-r3.db';
const DAY_MS = 86_400_000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export type SessionEndReason = 'USER' | 'AUTO_CUTOFF';
export type PlaceKind = 'DEALER' | 'CUSTOMER' | 'OTHER';

type PointRow = {
  recorded_at: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  mocked: number;
  app_state: string | null;
};

export type SessionRow = {
  id: number;
  started_at: number;
  ended_at: number | null;
  end_reason: SessionEndReason | null;
};

type PhotoRow = {
  id: number;
  taken_at: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  mocked: number;
  size_bytes: number;
  data_uri: string;
  address: string | null;
  place_kind: PlaceKind | null;
  place_name: string | null;
  note: string | null;
  dealer_id: string | null;
  customer_id: string | null;
  far_reason: string | null;
  new_dealer: string | null;
};

export type PhotoSummary = {
  id: number;
  takenAt: number;
  sizeBytes: number;
  address: string | null;
  placeName: string | null;
};

export type PhotoRecord = {
  id: number;
  takenAt: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  mocked: boolean;
  dataUri: string;
  address: string | null;
  placeKind: PlaceKind | null;
  placeName: string | null;
  note: string | null;
  /** Đại lý chọn từ danh mục trên máy chủ (A7). Bản thử chưa đăng nhập thì null. */
  dealerId: string | null;
  /** S1: khách hàng chọn từ danh sách khi check-in loại Khách hàng. */
  customerId: string | null;
  /** Lý do khi chụp xa đại lý quá bán kính (M4). */
  farReason: string | null;
  /** Đề xuất đại lý mới đi kèm check-in (M10), JSON theo newDealerInput. */
  newDealer: string | null;
};

export type TrackPoint = {
  recordedAt: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  mocked: boolean;
  appState: string | null;
};

export type TesterProfile = { employeeCode: string; employeeName: string; orgUnitName: string };

export type DayStats = {
  pointCount: number;
  keptCount: number;
  poorAccuracyCount: number;
  stopCount: number;
  mockedCount: number;
  backgroundCount: number;
  gpsDistanceM: number;
  gapCount: number;
  longestGapMinutes: number;
  lastPoint: { recordedAt: number; accuracy: number | null } | null;
  photoCount: number;
};

let db: SQLiteDatabase | null = null;

function getDb(): SQLiteDatabase {
  if (db) return db;
  const opened = openDatabaseSync(DB_NAME);
  opened.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS track_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recorded_at INTEGER NOT NULL UNIQUE,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      accuracy REAL,
      speed REAL,
      mocked INTEGER NOT NULL DEFAULT 0,
      app_state TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      end_reason TEXT
    );
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      taken_at INTEGER NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      accuracy REAL,
      mocked INTEGER NOT NULL DEFAULT 0,
      size_bytes INTEGER NOT NULL,
      data_uri TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS task_errors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      message TEXT NOT NULL
    );
  `);
  // Máy đã cài bản thử trước có bảng ảnh chưa có các cột này, thêm vào mà không mất ảnh cũ.
  const photoColumns = new Set(
    opened.getAllSync<{ name: string }>('PRAGMA table_info(photos)').map((c) => c.name),
  );
  for (const column of [
    'address',
    'place_kind',
    'place_name',
    'note',
    'client_id',
    'sync_error',
    'dealer_id',
    'far_reason',
    'new_dealer',
    'customer_id',
    'owner',
  ]) {
    if (!photoColumns.has(column)) opened.execSync(`ALTER TABLE photos ADD COLUMN ${column} TEXT`);
  }
  // Dữ liệu thử R3 có từ trước khi nối máy chủ thì không gửi lên: ảnh "legacy", điểm và phiên coi như đã gửi.
  if (!photoColumns.has('sync_status')) {
    opened.execSync("ALTER TABLE photos ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'legacy'");
  }
  addColumnIfMissing(opened, 'track_points', 'synced', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing(opened, 'sessions', 'synced', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing(opened, 'sessions', 'client_id', 'TEXT');
  // 02/12/2026: mã nhân viên chủ bản ghi, để máy dùng chung không gửi dữ liệu người trước bằng tài khoản người sau.
  addColumnIfMissing(opened, 'track_points', 'owner', 'TEXT');
  addColumnIfMissing(opened, 'sessions', 'owner', 'TEXT');
  opened.execSync(`
    CREATE INDEX IF NOT EXISTS track_points_unsynced ON track_points (synced, recorded_at);
    DELETE FROM photos WHERE sync_status = 'draft' AND taken_at < ${Date.now() - DAY_MS};
  `);
  db = opened;
  return opened;
}

function addColumnIfMissing(
  database: SQLiteDatabase,
  table: string,
  column: string,
  type: string,
): void {
  const columns = database.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!columns.some((c) => c.name === column)) {
    database.execSync(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

const OWNER_KEY = 'data_owner';

/** Mã nhân viên đang đăng nhập, lưu trong SQLite để tác vụ nền ghi GPS cũng đọc được. */
export function setDataOwner(employeeCode: string): void {
  setMeta(OWNER_KEY, employeeCode);
}

function dataOwner(): string | null {
  return getMeta(OWNER_KEY);
}

/**
 * Điều kiện bản ghi của người đang đăng nhập. Bản ghi cũ chưa có chủ (trước 02/12/2026) coi như của người hiện
 * tại như trước đây. Chưa đăng nhập lần nào (bản thử không nối máy chủ) thì không lọc.
 */
function mine(): { sql: string; args: string[] } {
  const owner = dataOwner();
  return owner
    ? { sql: '(owner IS NULL OR owner = ?)', args: [owner] }
    : { sql: '1 = 1', args: [] };
}

export function insertTrackPoints(
  locations: readonly LocationObject[],
  appState: string | null,
): number {
  if (locations.length === 0) return 0;
  const database = getDb();
  const owner = dataOwner();
  let inserted = 0;
  database.withTransactionSync(() => {
    const statement = database.prepareSync(
      `INSERT OR IGNORE INTO track_points (recorded_at, lat, lng, accuracy, speed, mocked, app_state, synced, owner)
       VALUES ($recordedAt, $lat, $lng, $accuracy, $speed, $mocked, $appState, 0, $owner)`,
    );
    try {
      for (const location of locations) {
        const result = statement.executeSync({
          $recordedAt: Math.round(location.timestamp),
          $lat: location.coords.latitude,
          $lng: location.coords.longitude,
          $accuracy: location.coords.accuracy,
          $speed: location.coords.speed,
          $mocked: location.mocked ? 1 : 0,
          $appState: appState,
          $owner: owner,
        });
        inserted += result.changes;
      }
    } finally {
      statement.finalizeSync();
    }
  });
  return inserted;
}

export function recordTaskError(message: string): void {
  getDb().runSync(
    'INSERT INTO task_errors (at, message) VALUES (?, ?)',
    Date.now(),
    message.slice(0, 500),
  );
}

export function countTaskErrorsSince(since: number): number {
  return (
    getDb().getFirstSync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM task_errors WHERE at >= ?',
      since,
    )?.n ?? 0
  );
}

function getMeta(key: string): string | null {
  return (
    getDb().getFirstSync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key)?.value ??
    null
  );
}

function setMeta(key: string, value: string): void {
  getDb().runSync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
}

/** Lúc đồng ý chia sẻ vị trí bản hiện tại. Đồng ý bản cũ (trước 17/11/2026) coi như chưa đồng ý. */
export function getConsentAt(): number | null {
  if (getMeta('consent_version') !== LOCATION_CONSENT_VERSION) return null;
  const value = getMeta('consent_at');
  return value ? Number(value) : null;
}

export function saveConsent(at: number): void {
  getDb().withTransactionSync(() => {
    setMeta('consent_at', String(at));
    setMeta('consent_version', LOCATION_CONSENT_VERSION);
  });
}

export function clearConsent(): void {
  getDb().runSync("DELETE FROM meta WHERE key IN ('consent_at', 'consent_version')");
}

export type ConsentAction = 'ACCEPT' | 'WITHDRAW';

/** Đồng ý hoặc rút lại lúc mất mạng thì giữ lại để gửi lên máy chủ sau. */
export function getPendingConsentAction(): ConsentAction | null {
  const value = getMeta('consent_pending');
  return value === 'ACCEPT' || value === 'WITHDRAW' ? value : null;
}

export function setPendingConsentAction(action: ConsentAction | null): void {
  if (action) setMeta('consent_pending', action);
  else getDb().runSync("DELETE FROM meta WHERE key = 'consent_pending'");
}

/** Độ lệch giờ máy so với giờ máy chủ lần đo gần nhất, dùng khi đang mất mạng (M2). */
export function getClockOffsetMs(): number {
  const value = Number(getMeta('clock_offset_ms'));
  return Number.isFinite(value) ? value : 0;
}

export function saveClockOffsetMs(offsetMs: number): void {
  setMeta('clock_offset_ms', String(Math.round(offsetMs)));
}

/** Giờ của điểm GPS cuối cùng đã ghi, để biết hành trình bị đứt khi app bị tắt. */
export function getLastPointAt(): number | null {
  const own = mine();
  return (
    getDb().getFirstSync<{ at: number | null }>(
      `SELECT MAX(recorded_at) AS at FROM track_points WHERE ${own.sql}`,
      ...own.args,
    )?.at ?? null
  );
}

/** Bản thử chưa có đăng nhập, người thử tự nhập để file Excel có đủ cột nhân viên. */
export function getTesterProfile(): TesterProfile {
  return {
    employeeCode: getMeta('employee_code') ?? '',
    employeeName: getMeta('employee_name') ?? '',
    orgUnitName: getMeta('org_unit_name') ?? '',
  };
}

export function saveTesterProfile(profile: TesterProfile): void {
  getDb().withTransactionSync(() => {
    setMeta('employee_code', profile.employeeCode.trim());
    setMeta('employee_name', profile.employeeName.trim());
    setMeta('org_unit_name', profile.orgUnitName.trim());
  });
}

/** Phiên đang mở của người đang đăng nhập; phiên người trước để lại không nối tiếp sang người sau. */
export function getOpenSession(): SessionRow | null {
  const own = mine();
  return getDb().getFirstSync<SessionRow>(
    `SELECT * FROM sessions WHERE ended_at IS NULL AND ${own.sql} ORDER BY started_at DESC LIMIT 1`,
    ...own.args,
  );
}

export function openSession(at: number): void {
  if (getOpenSession()) return;
  getDb().runSync(
    'INSERT INTO sessions (started_at, client_id, synced, owner) VALUES (?, ?, 0, ?)',
    at,
    newId(),
    dataOwner(),
  );
}

export function closeSession(at: number, reason: SessionEndReason): void {
  const own = mine();
  getDb().runSync(
    `UPDATE sessions SET ended_at = ?, end_reason = ?, synced = 0 WHERE ended_at IS NULL AND ${own.sql}`,
    at,
    reason,
    ...own.args,
  );
}

export function insertPhoto(photo: {
  takenAt: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  mocked: boolean;
  dataUri: string;
  address: string | null;
}): number {
  const base64Length = photo.dataUri.length - photo.dataUri.indexOf(',') - 1;
  const result = getDb().runSync(
    `INSERT INTO photos (taken_at, lat, lng, accuracy, mocked, size_bytes, data_uri, address, client_id, sync_status, owner)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
    photo.takenAt,
    photo.lat,
    photo.lng,
    photo.accuracy,
    photo.mocked ? 1 : 0,
    Math.round((base64Length * 3) / 4),
    photo.dataUri,
    photo.address,
    newId(),
    dataOwner(),
  );
  return result.lastInsertRowId;
}

/** Lưu nơi check-in và đưa vào hàng chờ gửi. Ảnh nháp chưa lưu thì không gửi, không xuất. */
export function updatePhotoPlace(
  id: number,
  place: {
    kind: PlaceKind;
    name: string;
    note: string;
    dealerId: string | null;
    customerId?: string | null;
    farReason: string | null;
    newDealer?: string | null;
  },
): void {
  getDb().runSync(
    `UPDATE photos SET place_kind = ?, place_name = ?, note = ?, dealer_id = ?, customer_id = ?, far_reason = ?, new_dealer = ?,
       sync_status = CASE WHEN sync_status = 'draft' THEN 'pending' ELSE sync_status END
     WHERE id = ?`,
    place.kind,
    place.name.trim() || null,
    place.note.trim() || null,
    place.kind === 'DEALER' ? place.dealerId : null,
    place.kind === 'CUSTOMER' ? (place.customerId ?? null) : null,
    place.kind === 'DEALER' ? place.farReason?.trim() || null : null,
    place.kind === 'OTHER' ? (place.newDealer ?? null) : null,
    id,
  );
}

export function updatePhotoAddress(id: number, address: string): void {
  getDb().runSync('UPDATE photos SET address = ? WHERE id = ?', address, id);
}

export function listPhotosBetween(from: number, to: number): PhotoSummary[] {
  const own = mine();
  return getDb()
    .getAllSync<Pick<PhotoRow, 'id' | 'taken_at' | 'size_bytes' | 'address' | 'place_name'>>(
      `SELECT id, taken_at, size_bytes, address, place_name FROM photos
       WHERE taken_at >= ? AND taken_at < ? AND sync_status != 'draft' AND ${own.sql}
       ORDER BY taken_at DESC`,
      from,
      to,
      ...own.args,
    )
    .map((row) => ({
      id: row.id,
      takenAt: row.taken_at,
      sizeBytes: row.size_bytes,
      address: row.address,
      placeName: row.place_name,
    }));
}

export function getPhotoDataUri(id: number): string | null {
  return (
    getDb().getFirstSync<{ data_uri: string }>('SELECT data_uri FROM photos WHERE id = ?', id)
      ?.data_uri ?? null
  );
}

export function readPhotosBetween(from: number, to: number): PhotoRecord[] {
  const own = mine();
  return getDb()
    .getAllSync<PhotoRow>(
      `SELECT * FROM photos WHERE taken_at >= ? AND taken_at < ? AND sync_status != 'draft' AND ${own.sql}
       ORDER BY taken_at`,
      from,
      to,
      ...own.args,
    )
    .map((row) => ({
      id: row.id,
      takenAt: row.taken_at,
      lat: row.lat,
      lng: row.lng,
      accuracy: row.accuracy,
      mocked: row.mocked === 1,
      dataUri: row.data_uri,
      address: row.address,
      placeKind: row.place_kind,
      placeName: row.place_name,
      note: row.note,
      dealerId: row.dealer_id,
      customerId: row.customer_id ?? null,
      farReason: row.far_reason,
      newDealer: row.new_dealer,
    }));
}

function pointsBetween(from: number, to: number): PointRow[] {
  const own = mine();
  return getDb().getAllSync<PointRow>(
    `SELECT recorded_at, lat, lng, accuracy, speed, mocked, app_state
     FROM track_points WHERE recorded_at >= ? AND recorded_at < ? AND ${own.sql} ORDER BY recorded_at`,
    from,
    to,
    ...own.args,
  );
}

export function readPointsBetween(from: number, to: number): TrackPoint[] {
  return pointsBetween(from, to).map((p) => ({
    recordedAt: p.recorded_at,
    lat: p.lat,
    lng: p.lng,
    accuracy: p.accuracy,
    speed: p.speed,
    mocked: p.mocked === 1,
    appState: p.app_state,
  }));
}

export type DayTrack = { sessions: SessionRow[]; track: FilteredTrack; points: PointRow[] };

/** Đọc và lọc vết một ngày. Km không cộng đoạn nối giữa hai phiên vì lúc đó app không ghi. */
export function readDayTrack(dayStart: number): DayTrack {
  const dayEnd = dayStart + DAY_MS;
  const points = pointsBetween(dayStart, dayEnd);
  // Phiên mở từ hôm trước vẫn tính cho các điểm sáng nay.
  const own = mine();
  const sessions = getDb().getAllSync<SessionRow>(
    `SELECT * FROM sessions WHERE started_at < ? AND (ended_at IS NULL OR ended_at >= ?) AND ${own.sql}
     ORDER BY started_at`,
    dayEnd,
    dayStart,
    ...own.args,
  );
  const starts = sessions.map((s) => s.started_at);
  const raw: RawPoint[] = points.map((p) => ({
    recordedAt: p.recorded_at,
    lat: p.lat,
    lng: p.lng,
    accuracy: p.accuracy,
    segment: segmentOf(starts, p.recorded_at),
  }));
  return { sessions, track: filterTrack(raw, trackFilterOf(getTrackingSettings())), points };
}

export function computeDayStats(dayStart: number): DayStats {
  const dayEnd = dayStart + DAY_MS;
  const { track, points } = readDayTrack(dayStart);
  let mockedCount = 0;
  let backgroundCount = 0;
  for (const point of points) {
    if (point.mocked) mockedCount += 1;
    if (point.app_state && point.app_state !== 'active') backgroundCount += 1;
  }
  const last = points.at(-1);
  const own = mine();
  const photoCount =
    getDb().getFirstSync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM photos
       WHERE taken_at >= ? AND taken_at < ? AND sync_status != 'draft' AND ${own.sql}`,
      dayStart,
      dayEnd,
      ...own.args,
    )?.n ?? 0;

  return {
    pointCount: points.length,
    keptCount: track.kept.length,
    poorAccuracyCount: track.poorAccuracyCount,
    stopCount: track.stopCount,
    mockedCount,
    backgroundCount,
    gpsDistanceM: track.distanceM,
    gapCount: track.gapCount,
    longestGapMinutes: track.longestGapMinutes,
    lastPoint: last ? { recordedAt: last.recorded_at, accuracy: last.accuracy } : null,
    photoCount,
  };
}

/** Các ngày (mốc 00:00 giờ Việt Nam) có điểm GPS hoặc ảnh, mới nhất trước. */
export function listDaysWithData(limit: number): number[] {
  const own = mine();
  const rows = getDb().getAllSync<{ day: number }>(
    `SELECT day FROM (
       SELECT (recorded_at + ${VN_OFFSET_MS}) / ${DAY_MS} AS day FROM track_points WHERE ${own.sql}
       UNION SELECT (taken_at + ${VN_OFFSET_MS}) / ${DAY_MS} AS day FROM photos WHERE ${own.sql}
     ) GROUP BY day ORDER BY day DESC LIMIT ?`,
    ...own.args,
    ...own.args,
    limit,
  );
  return rows.map((row) => row.day * DAY_MS - VN_OFFSET_MS);
}

export function clearAllTestData(): void {
  getDb().execSync(
    'DELETE FROM track_points; DELETE FROM photos; DELETE FROM sessions; DELETE FROM task_errors;',
  );
}

export function deleteDraftPhoto(id: number): void {
  getDb().runSync("DELETE FROM photos WHERE id = ? AND sync_status = 'draft'", id);
}

// ---------- Hàng đợi gửi lên máy chủ (M3, M12) ----------

export type PhotoSyncStatus = 'legacy' | 'draft' | 'pending' | 'row_synced' | 'synced' | 'failed';

export type QueuedCheckIn = PhotoRecord & { clientId: string; status: PhotoSyncStatus };

/** Lượt check-in đã lưu trên máy trong khoảng thời gian, cho tab Lịch sử (M6). Không gồm ảnh nháp. */
export type LocalHistoryRow = PhotoRecord & {
  clientId: string | null;
  status: PhotoSyncStatus;
};

export function readLocalHistory(from: number, to: number): LocalHistoryRow[] {
  const own = mine();
  return getDb()
    .getAllSync<PhotoRow & { client_id: string | null; sync_status: PhotoSyncStatus }>(
      `SELECT * FROM photos WHERE taken_at >= ? AND taken_at < ? AND sync_status != 'draft' AND ${own.sql}
       ORDER BY taken_at`,
      from,
      to,
      ...own.args,
    )
    .map((row) => ({
      id: row.id,
      takenAt: row.taken_at,
      lat: row.lat,
      lng: row.lng,
      accuracy: row.accuracy,
      mocked: row.mocked === 1,
      // Danh sách không cần ảnh; xem ảnh thì đọc riêng bằng getPhotoDataUri.
      dataUri: '',
      address: row.address,
      placeKind: row.place_kind,
      placeName: row.place_name,
      note: row.note,
      dealerId: row.dealer_id,
      customerId: row.customer_id ?? null,
      farReason: row.far_reason,
      newDealer: row.new_dealer,
      clientId: row.client_id,
      status: row.sync_status,
    }));
}

export function listQueuedCheckIns(limit: number): QueuedCheckIn[] {
  const own = mine();
  return getDb()
    .getAllSync<PhotoRow & { client_id: string; sync_status: PhotoSyncStatus }>(
      `SELECT * FROM photos WHERE sync_status IN ('pending', 'row_synced') AND ${own.sql}
       ORDER BY taken_at LIMIT ?`,
      ...own.args,
      limit,
    )
    .map((row) => ({
      id: row.id,
      takenAt: row.taken_at,
      lat: row.lat,
      lng: row.lng,
      accuracy: row.accuracy,
      mocked: row.mocked === 1,
      dataUri: row.data_uri,
      address: row.address,
      placeKind: row.place_kind,
      placeName: row.place_name,
      note: row.note,
      dealerId: row.dealer_id,
      customerId: row.customer_id ?? null,
      farReason: row.far_reason,
      newDealer: row.new_dealer,
      clientId: row.client_id,
      status: row.sync_status,
    }));
}

export function setCheckInSyncStatus(
  id: number,
  status: PhotoSyncStatus,
  error: string | null,
): void {
  getDb().runSync(
    'UPDATE photos SET sync_status = ?, sync_error = ? WHERE id = ?',
    status,
    error,
    id,
  );
}

export function listUnsyncedPoints(limit: number): TrackPoint[] {
  const own = mine();
  return getDb()
    .getAllSync<PointRow>(
      `SELECT recorded_at, lat, lng, accuracy, speed, mocked, app_state FROM track_points
       WHERE synced = 0 AND ${own.sql} ORDER BY recorded_at LIMIT ?`,
      ...own.args,
      limit,
    )
    .map((p) => ({
      recordedAt: p.recorded_at,
      lat: p.lat,
      lng: p.lng,
      accuracy: p.accuracy,
      speed: p.speed,
      mocked: p.mocked === 1,
      appState: p.app_state,
    }));
}

export function markPointsSynced(from: number, to: number): void {
  const own = mine();
  getDb().runSync(
    `UPDATE track_points SET synced = 1
     WHERE synced = 0 AND recorded_at >= ? AND recorded_at <= ? AND ${own.sql}`,
    from,
    to,
    ...own.args,
  );
}

export function listUnsyncedSessions(): (SessionRow & { client_id: string })[] {
  const own = mine();
  return getDb().getAllSync<SessionRow & { client_id: string }>(
    `SELECT * FROM sessions WHERE synced = 0 AND client_id IS NOT NULL AND ${own.sql} ORDER BY started_at`,
    ...own.args,
  );
}

/** Phiên kết thúc trong lúc đang gửi thì giữ chưa gửi để lần sau gửi giờ kết thúc. */
export function markSessionSynced(id: number, endedAt: number | null): void {
  getDb().runSync('UPDATE sessions SET synced = 1 WHERE id = ? AND ended_at IS ?', id, endedAt);
}

export type PendingCounts = {
  checkIns: number;
  failedCheckIns: number;
  points: number;
  sessions: number;
};

/** Dữ liệu chờ gửi của người đang đăng nhập. Phiên ghi tính riêng để biết còn giờ kết thúc chưa gửi. */
export function countPending(): PendingCounts {
  const database = getDb();
  const own = mine();
  const one = (sql: string) =>
    database.getFirstSync<{ n: number }>(`${sql} AND ${own.sql}`, ...own.args)?.n ?? 0;
  return {
    checkIns: one(
      "SELECT COUNT(*) AS n FROM photos WHERE sync_status IN ('pending', 'row_synced')",
    ),
    failedCheckIns: one("SELECT COUNT(*) AS n FROM photos WHERE sync_status = 'failed'"),
    points: one('SELECT COUNT(*) AS n FROM track_points WHERE synced = 0'),
    sessions: one('SELECT COUNT(*) AS n FROM sessions WHERE synced = 0 AND client_id IS NOT NULL'),
  };
}

/** Nháp tuyến trên máy (S8), theo kỳ; gửi duyệt xong thì xoá. */
export function getRouteDraft(periodKey: string): string | null {
  return getMeta(`route_draft:${periodKey}`);
}

export function saveRouteDraft(periodKey: string, json: string): void {
  setMeta(`route_draft:${periodKey}`, json);
}

export function clearRouteDraft(periodKey: string): void {
  getDb().runSync('DELETE FROM meta WHERE key = ?', `route_draft:${periodKey}`);
}

/**
 * Tham số ghi hành trình lấy từ máy chủ lần gần nhất (A9b). Chưa lấy được lần nào hoặc dữ liệu hỏng thì dùng
 * giá trị mặc định, trùng với mặc định ở trang Tham số.
 */
export function getTrackingSettings(): MobileTrackingSettings {
  const raw = getMeta('tracking_settings');
  if (!raw) return DEFAULT_TRACKING_SETTINGS;
  try {
    const parsed = mobileTrackingSettings.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_TRACKING_SETTINGS;
  } catch {
    return DEFAULT_TRACKING_SETTINGS;
  }
}

export function saveTrackingSettings(settings: MobileTrackingSettings): void {
  setMeta('tracking_settings', JSON.stringify(settings));
}

function mobileGuideKey(employeeCode: string | null): string {
  const normalized = employeeCode?.trim().toLowerCase();
  return `mobile_guide_seen:v1:${normalized || 'guest'}`;
}

/** Đã xem hướng dẫn lần đầu trên app cho tài khoản này chưa. */
export function hasSeenMobileGuide(employeeCode: string | null): boolean {
  return getMeta(mobileGuideKey(employeeCode)) === '1';
}

export function markMobileGuideSeen(employeeCode: string | null): void {
  setMeta(mobileGuideKey(employeeCode), '1');
}
