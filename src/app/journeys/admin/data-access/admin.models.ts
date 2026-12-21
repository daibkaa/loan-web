/** Model khop voi spec admin-users-client-api.yaml (/client-api/v1/admin/users/**). */
export type Role = 'CUSTOMER' | 'OFFICER' | 'ADMIN';
export const ROLES: Role[] = ['CUSTOMER', 'OFFICER', 'ADMIN'];
export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: 'Khách hàng',
  OFFICER: 'Cán bộ',
  ADMIN: 'Quản trị',
};

export interface PageMeta {
  page: number;
  size: number;
  totalElements: number;
}

export interface Page<T> {
  items: T[];
  page: PageMeta;
}

export interface User {
  userId: string;
  username: string;
  email: string;
  fullName?: string;
  enabled: boolean;
  roles: Role[];
}

export interface CreateUserRequest {
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  initialPassword: string;
  roles: Role[];
}

export interface SetUserStatusRequest {
  enabled: boolean;
}

// ---------- admin-users-client-api.yaml: nhat ky phan quyen ----------

export type RoleChangeAction = 'GRANT' | 'REVOKE';

export interface RoleChange {
  id: number;
  actor: string;
  targetUserId: string;
  action: RoleChangeAction;
  role: Role;
  changedAt: string;
}

export interface GrantRoleRequest {
  role: Role;
}

// ---------- admin-loans-client-api.yaml: read model ho so (khong goi Loan Service) ----------

export type AdminLoanStatus =
  | 'PENDING'
  | 'SCORING'
  | 'WAITING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'FAILED';

export const ADMIN_LOAN_STATUSES: AdminLoanStatus[] = [
  'PENDING',
  'SCORING',
  'WAITING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'FAILED',
];

export type DisbursementViewStatus = 'NONE' | 'SUCCEEDED' | 'FAILED' | 'FAILED_COMPENSATED';

export const DISBURSEMENT_LABEL: Record<DisbursementViewStatus, string> = {
  NONE: 'Chưa giải ngân',
  SUCCEEDED: 'Đã giải ngân',
  FAILED: 'Giải ngân lỗi',
  FAILED_COMPENSATED: 'Lỗi, đã bù trừ',
};

export interface AdminLoan {
  loanId: string;
  customerId: string;
  status: AdminLoanStatus;
  amount?: number | null;
  termMonths?: number | null;
  purpose?: string | null;
  declaredMonthlyIncome?: number | null;
  currency?: string | null;
  submittedAt?: string | null;
  score?: number | null;
  band?: string | null;
  ruleVersion?: string | null;
  decision?: 'APPROVED' | 'REJECTED' | null;
  decidedBy?: string | null;
  decidedAt?: string | null;
  rejectionReason?: string | null;
  failureReason?: string | null;
  disbursementStatus: DisbursementViewStatus;
  lastEventType: string;
  lastEventAt: string;
  updatedAt: string;
}

// ---------- admin-dead-letters-client-api.yaml: event loi vinh vien + replay ----------

export interface DeadLetter {
  deadLetterId: number;
  dltTopic: string;
  originalTopic: string;
  partition: number;
  offset: number;
  messageKey?: string | null;
  eventId?: string | null;
  eventType?: string | null;
  loanId?: string | null;
  errorMessage?: string | null;
  payload: string;
  receivedAt: string;
  replayedAt?: string | null;
  replayedBy?: string | null;
}

export interface ReplayResult {
  deadLetterId: number;
  originalTopic: string;
  eventId?: string | null;
  replayedAt: string;
  replayedBy: string;
}
