/** Khop schema trong loan-service-api.yaml. */
export type LoanStatus = 'PENDING' | 'SCORING' | 'WAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'FAILED';

export interface LoanSummary {
  loanId: string;
  status: LoanStatus;
  amount: number;
  termMonths: number;
  createdAt: string;
}

export interface LoanDetail extends LoanSummary {
  purpose: string;
  declaredMonthlyIncome: number;
  currency: 'VND';
  updatedAt: string;
  rejectionReason?: string | null;
  decidedAt?: string | null;
  failureReason?: 'SCORING_FAILED' | 'PROCESSING_TIMEOUT' | null;
  disbursementStatus: 'NONE' | 'SUCCEEDED' | 'FAILED_COMPENSATED';
  history: { status: LoanStatus; at: string }[];
}

/** Khop PageMeta cua backend: page 0-based, KHONG co totalPages. */
export interface PageMeta { page: number; size: number; totalElements: number; }
export interface LoanPage { items: LoanSummary[]; page: PageMeta; }

export interface SubmitLoanRequest {
  amount: number;
  termMonths: number;
  purpose: string;
  declaredMonthlyIncome: number;
  currency: 'VND';
}

export const CANCELLABLE: LoanStatus[] = ['PENDING', 'SCORING'];
/** Trang thai con dang chay -> man chi tiet tu lam moi. */
export const IN_PROGRESS: LoanStatus[] = ['PENDING', 'SCORING', 'WAITING_APPROVAL'];

export const STATUS_LABEL: Record<LoanStatus, string> = {
  PENDING: 'Mới gửi',
  SCORING: 'Đang đánh giá',
  WAITING_APPROVAL: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
  FAILED: 'Thất bại',
};

export const FAILURE_LABEL: Record<string, string> = {
  SCORING_FAILED: 'Không đánh giá được hồ sơ',
  PROCESSING_TIMEOUT: 'Quá thời gian xử lý',
};

export const DISBURSEMENT_LABEL: Record<LoanDetail['disbursementStatus'], string> = {
  NONE: 'Chưa giải ngân',
  SUCCEEDED: 'Đã giải ngân',
  FAILED_COMPENSATED: 'Giải ngân lỗi, đã hoàn tác',
};

export const FIELD_LABEL: Record<string, string> = {
  amount: 'Số tiền vay',
  termMonths: 'Kỳ hạn',
  purpose: 'Mục đích vay',
  declaredMonthlyIncome: 'Thu nhập hàng tháng',
  currency: 'Loại tiền',
};
