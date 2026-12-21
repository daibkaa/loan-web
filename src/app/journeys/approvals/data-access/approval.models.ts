/** Model theo approval-service-api.yaml. */
export type ScoreBand = 'ELIGIBLE' | 'MANUAL_REVIEW' | 'NOT_ELIGIBLE';
export const BAND_LABEL: Record<ScoreBand, string> = {
  ELIGIBLE: 'Đủ điều kiện',
  MANUAL_REVIEW: 'Cần xem xét',
  NOT_ELIGIBLE: 'Không đủ điều kiện',
};

export interface QueueItem {
  loanId: string;
  customerId: string;
  amount: number;
  termMonths: number;
  purpose: string;
  declaredMonthlyIncome: number;
  score: number;
  band: ScoreBand;
  queuedAt: string;
}

export interface QueueItemPage {
  items: QueueItem[];
  page: { page: number; size: number; totalElements: number };
}

export interface DecisionRequest { decision: 'APPROVED' | 'REJECTED'; rejectionReason?: string; }

export interface Decision {
  loanId: string;
  decision: 'APPROVED' | 'REJECTED';
  decidedBy: string;
  decidedByName?: string;
  decidedAt: string;
  rejectionReason?: string | null;
}
