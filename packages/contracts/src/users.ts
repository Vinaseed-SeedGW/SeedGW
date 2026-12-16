import { z } from 'zod';
import { passwordPolicy } from './auth';
import { MAX_EXPORT_ROWS, MAX_PAGE_SIZE, pageResult } from './common';

export const userStatus = z.enum(['ACTIVE', 'LOCKED']);
export type UserStatus = z.infer<typeof userStatus>;

export const userSummary = z.object({
  id: z.uuid(),
  employeeCode: z.string(),
  fullName: z.string(),
  orgUnitName: z.string().nullable(),
  jobTitle: z.string().nullable(),
  /** Các Quản lý (A12: một hoặc nhiều), dạng `QL001 - Họ tên, QL002 - Họ tên`. */
  managerLabel: z.string().nullable(),
  roleNames: z.array(z.string()),
  status: userStatus,
  /** Đã liên kết đăng nhập VNS-SSO (16/12/2026). */
  ssoLinked: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type UserSummary = z.infer<typeof userSummary>;

/** Lọc tài khoản chưa có đơn vị. */
export const USER_ORG_UNIT_NONE = 'NONE';
export const USER_ORG_UNIT_NONE_SLUG = 'chua-co';

const userSort = z.enum([
  'employeeCode',
  '-employeeCode',
  'fullName',
  '-fullName',
  'createdAt',
  '-createdAt',
]);

const DEFAULT_USER_SORT = 'employeeCode';
const USERS_PAGE_SIZE = 20;

export const listUsersInput = z.object({
  q: z.string().trim().max(100).optional(),
  status: userStatus.optional(),
  orgUnitId: z.union([z.uuid(), z.literal(USER_ORG_UNIT_NONE)]).optional(),
  /** Chỉ tài khoản có máy đang chờ duyệt (khi bật tham số Duyệt máy mới). */
  devicePending: z.boolean().optional(),
  sort: userSort.default(DEFAULT_USER_SORT),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(MAX_PAGE_SIZE).default(USERS_PAGE_SIZE),
});
export type ListUsersInput = z.infer<typeof listUsersInput>;

export const listUsersResult = pageResult(userSummary);
export type ListUsersResult = z.infer<typeof listUsersResult>;

// Doi tham so tren URL sang dau vao cua ham. Gia tri sai thi dung mac dinh.
export const usersUrlParams = z
  .object({
    q: z.string().trim().max(100).optional().catch(undefined),
    'trang-thai': userStatus.optional().catch(undefined),
    'don-vi': z
      .union([z.literal(USER_ORG_UNIT_NONE_SLUG).transform(() => USER_ORG_UNIT_NONE), z.uuid()])
      .optional()
      .catch(undefined),
    'thiet-bi': z.enum(['cho-duyet']).optional().catch(undefined),
    'sap-xep': userSort.catch(DEFAULT_USER_SORT),
    trang: z.coerce.number().int().positive().max(1_000_000).catch(1),
  })
  .transform((url): ListUsersInput => ({
    q: url.q || undefined,
    status: url['trang-thai'],
    orgUnitId: url['don-vi'],
    devicePending: url['thiet-bi'] === 'cho-duyet' || undefined,
    sort: url['sap-xep'],
    page: url.trang,
    pageSize: USERS_PAGE_SIZE,
  }));

export const employeeCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9._-]{2,30}$/,
    'Mã nhân viên gồm 2 đến 30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch',
  );

// Cac truong khong bat buoc giu kieu chuoi, chuoi rong duoc luu thanh null o may chu.
export const userProfileFields = {
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ tên cần ít nhất 2 ký tự')
    .max(100, 'Họ tên tối đa 100 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(/^(0\d{9,10})?$/, 'Số điện thoại gồm 10 hoặc 11 chữ số, bắt đầu bằng 0'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, 'Email quá dài')
    .refine((value) => value === '' || z.email().safeParse(value).success, 'Email không hợp lệ'),
  jobTitle: z.string().trim().max(100, 'Chức danh tối đa 100 ký tự'),
};

/** A12: số Quản lý tối đa của một nhân viên. */
export const MAX_MANAGERS_PER_USER = 10;

const userAssignmentFields = {
  hiredAt: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.iso.date().safeParse(value).success,
      'Ngày vào làm không hợp lệ, cần dạng dd/mm/yyyy',
    ),
  orgUnitId: z.uuid({ error: 'Vui lòng chọn đơn vị' }),
  /** A12: một nhân viên có một hoặc nhiều Quản lý. */
  managerIds: z
    .array(z.uuid({ error: 'Quản lý không hợp lệ' }))
    .max(MAX_MANAGERS_PER_USER, `Chọn tối đa ${MAX_MANAGERS_PER_USER} Quản lý`),
  roleIds: z
    .array(z.uuid({ error: 'Vai trò không hợp lệ' }))
    .min(1, 'Vui lòng chọn ít nhất một vai trò')
    .max(20, 'Chọn tối đa 20 vai trò'),
};

// 25/11/2026: quản trị tự đặt mật khẩu khi tạo hoặc đặt lại, không sinh mật khẩu ngẫu nhiên.
const adminPasswordFields = {
  password: passwordPolicy,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu'),
  /** Bật thì người dùng phải đổi mật khẩu trên web rồi mới đăng nhập được app. */
  mustChangePassword: z.boolean(),
};

const PASSWORD_MISMATCH = { path: ['confirmPassword'], message: 'Mật khẩu nhập lại không khớp' };

export const createUserInput = z
  .object({
    employeeCode: employeeCodeField,
    ...userProfileFields,
    ...userAssignmentFields,
    ...adminPasswordFields,
  })
  .refine((value) => value.password === value.confirmPassword, PASSWORD_MISMATCH);
export type CreateUserInput = z.infer<typeof createUserInput>;

export const updateUserInput = z.object({
  id: z.uuid(),
  ...userProfileFields,
  ...userAssignmentFields,
});
export type UpdateUserInput = z.infer<typeof updateUserInput>;

export type SelectOption = { value: string; label: string };

export type UserFormOptions = {
  orgUnits: SelectOption[];
  managers: SelectOption[];
  roles: SelectOption[];
};

export const MAX_BULK_USERS = 500;

export const setUsersActiveInput = z.object({
  ids: z.array(z.uuid()).min(1).max(MAX_BULK_USERS, `Chỉ xử lý tối đa ${MAX_BULK_USERS} dòng`),
  isActive: z.boolean(),
});

export const mobileDeviceStatus = z.enum(['PENDING', 'ACTIVE', 'REVOKED']);
export type MobileDeviceStatus = z.infer<typeof mobileDeviceStatus>;

export const MOBILE_DEVICE_STATUS_LABEL: Record<MobileDeviceStatus, string> = {
  PENDING: 'Chờ duyệt',
  ACTIVE: 'Đang dùng',
  REVOKED: 'Đã thu hồi',
};

export const setMobileDeviceStatusInput = z.object({
  deviceId: z.uuid(),
  status: z.enum(['ACTIVE', 'REVOKED']),
});

export type UserDevice = {
  id: string;
  name: string;
  platform: string;
  status: MobileDeviceStatus;
  lastSeenAt: string | null;
  /** M5: null là app chưa báo (bản cũ). */
  isRooted: boolean | null;
  createdAt: string;
};

// Do may chu tinh, giao dien chi dung de an hien nut.
export type UserAllowedActions = {
  edit: boolean;
  lock: boolean;
  resetPassword: boolean;
  impersonate: boolean;
};

export type UserDetail = {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string;
  jobTitle: string;
  hiredAt: string;
  orgUnitId: string | null;
  managerIds: string[];
  roleIds: string[];
  roleNames: string[];
  status: UserStatus;
  mustChangePassword: boolean;
  loginLockedUntil: string | null;
  /** Liên kết VNS-SSO: tên đăng nhập SSO và lúc liên kết; null khi chưa liên kết. */
  sso: { username: string | null; linkedAt: string } | null;
  devices: UserDevice[];
  allowed: UserAllowedActions;
};

export type CreatedUser = { id: string; employeeCode: string };

export const setUserPasswordInput = z
  .object({ id: z.uuid(), ...adminPasswordFields })
  .refine((value) => value.password === value.confirmPassword, PASSWORD_MISMATCH);
export type SetUserPasswordInput = z.infer<typeof setUserPasswordInput>;

export const exportUsersInput = z.object({
  filter: listUsersInput.pick({ q: true, status: true, orgUnitId: true, sort: true }),
  ids: z.array(z.uuid()).max(MAX_EXPORT_ROWS),
});

// ---------- Nhân viên được giao cho Quản lý (A12: một nhân viên có thể thuộc nhiều Quản lý) ----------

export const MAX_TEAM_CHANGES = 200;

/** Thêm người vào nhóm của Quản lý này (giữ các Quản lý khác của họ) hoặc bỏ khỏi nhóm. */
export const updateDirectReportsInput = z
  .object({
    managerId: z.uuid(),
    addIds: z.array(z.uuid()).max(MAX_TEAM_CHANGES, `Mỗi lần tối đa ${MAX_TEAM_CHANGES} người`),
    removeIds: z.array(z.uuid()).max(MAX_TEAM_CHANGES, `Mỗi lần tối đa ${MAX_TEAM_CHANGES} người`),
  })
  .refine((value) => value.addIds.length + value.removeIds.length > 0, {
    message: 'Chưa chọn nhân viên nào',
  })
  .refine((value) => !value.addIds.includes(value.managerId), {
    message: 'Một người không thể tự quản lý chính mình',
  });
export type UpdateDirectReportsInput = z.infer<typeof updateDirectReportsInput>;

export type DirectReport = {
  id: string;
  employeeCode: string;
  fullName: string;
  orgUnitName: string | null;
  jobTitle: string | null;
  status: UserStatus;
};

/** Người có thể thêm vào nhóm: đang hoạt động, trong phạm vi người sửa, chưa thuộc nhóm này. */
export type DirectReportCandidate = {
  id: string;
  employeeCode: string;
  fullName: string;
  orgUnitId: string | null;
  /** Các Quản lý hiện có của người này; thêm vào nhóm này không bỏ ai. */
  currentManagerLabel: string | null;
};

export type DirectReportsPanelData = {
  reports: DirectReport[];
  candidates: DirectReportCandidate[];
  orgUnits: SelectOption[];
  /** Đơn vị chọn sẵn khi mở ô thêm: đơn vị của người quản lý. */
  defaultOrgUnitId: string | null;
};

/** Trang Hồ sơ của tôi (10/12/2026), mở từ menu tên người dùng ở góc phải. */
export type MyProfile = {
  employeeCode: string;
  fullName: string;
  jobTitle: string | null;
  phone: string | null;
  email: string | null;
  orgUnitName: string | null;
  roleNames: string[];
  dataScopeLabel: string;
  managers: { employeeCode: string; fullName: string }[];
};
