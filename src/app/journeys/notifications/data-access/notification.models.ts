/** Model theo notification-service-api.yaml. */
export type NotificationType =
  | 'LOAN_APPROVED' | 'LOAN_REJECTED' | 'DISBURSEMENT_SUCCEEDED' | 'DISBURSEMENT_FAILED' | 'SCORING_FAILED' | 'PROCESSING_FAILED';

export interface AppNotification {
  notificationId: string;
  loanId: string;
  type: NotificationType;
  content: string;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationPage {
  items: AppNotification[];
  page: { page: number; size: number; totalElements: number };
  unreadCount: number;
}

/** Tieu de + kieu hien thi theo loai (success / danger / info). */
export const TYPE_META: Record<NotificationType, { title: string; tone: 'success' | 'danger' | 'info'; icon: string }> = {
  LOAN_APPROVED: { title: 'Hồ sơ được phê duyệt', tone: 'success', icon: 'check' },
  LOAN_REJECTED: { title: 'Hồ sơ bị từ chối', tone: 'danger', icon: 'x' },
  DISBURSEMENT_SUCCEEDED: { title: 'Giải ngân thành công', tone: 'success', icon: 'bank' },
  DISBURSEMENT_FAILED: { title: 'Giải ngân không thành công', tone: 'danger', icon: 'alert' },
  SCORING_FAILED: { title: 'Không đánh giá được hồ sơ', tone: 'danger', icon: 'alert' },
  PROCESSING_FAILED: { title: 'Hồ sơ xử lý thất bại', tone: 'danger', icon: 'alert' },
};
