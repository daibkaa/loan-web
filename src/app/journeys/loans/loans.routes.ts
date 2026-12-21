import { Routes } from '@angular/router';
import { permissionGuard } from '../../auth/auth.guards';

/** Route con cua journey Ho so vay (mount tai /loans trong app.routes.ts). */
export const LOANS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./feature-loan-list/loan-list.component').then((m) => m.LoanListComponent) },
  {
    path: 'new', canActivate: [permissionGuard], data: { permission: 'canSubmitLoan' },
    loadComponent: () => import('./feature-loan-submit/loan-submit.component').then((m) => m.LoanSubmitComponent),
  },
  { path: ':loanId', loadComponent: () => import('./feature-loan-detail/loan-detail.component').then((m) => m.LoanDetailComponent) },
];
