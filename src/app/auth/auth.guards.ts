import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Permission } from './permissions';

/** Chua dang nhap -> chuyen sang Keycloak, quay lai dung URL dang mo. */
export const authGuard: CanActivateFn = (_r, state) => {
  const auth = inject(AuthService);
  if (auth.loggedIn()) return true;
  auth.login(state.url);
  return false;
};

/** Dung trong route data: { permission: 'canViewLoans' }. Sai role -> /forbidden. */
export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const p = route.data['permission'] as Permission;
  return auth.has(p) || inject(Router).createUrlTree(['/forbidden']);
};

/** Trang chu: dua ve man hinh chinh theo role. */
export const homeRedirect = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.has('canViewLoans')) return router.createUrlTree(['/loans']);
  if (auth.has('canViewApprovalQueue')) return router.createUrlTree(['/approvals']);
  if (auth.has('canViewAdmin')) return router.createUrlTree(['/admin']);
  return router.createUrlTree(['/forbidden']);
};
