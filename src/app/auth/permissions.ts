/** Role realm Keycloak (giong backend). */
export type Role = 'CUSTOMER' | 'OFFICER' | 'ADMIN';

/** Quyen man hinh -> role duoc phep. Doi chieu @PreAuthorize phia service. */
export const PERMISSIONS = {
  canViewLoans: ['CUSTOMER'],
  canSubmitLoan: ['CUSTOMER'],
  canCancelLoan: ['CUSTOMER'],
  canViewNotifications: ['CUSTOMER'],
  canViewApprovalQueue: ['OFFICER'],
  canViewAdmin: ['ADMIN'],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof PERMISSIONS;
