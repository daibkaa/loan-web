import { Routes } from '@angular/router';
import { authGuard, homeRedirect, permissionGuard } from './auth/auth.guards';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [homeRedirect], children: [] },
      {
        path: 'loans',
        canActivate: [permissionGuard],
        data: { permission: 'canViewLoans' },
        loadChildren: () => import('./journeys/loans/loans.routes').then((m) => m.LOANS_ROUTES),
      },
      {
        path: 'notifications', canActivate: [permissionGuard], data: { permission: 'canViewNotifications' },
        loadComponent: () => import('./journeys/notifications/notifications.component').then((m) => m.NotificationsComponent)
      },
      {
        path: 'approvals', canActivate: [permissionGuard], data: { permission: 'canViewApprovalQueue' },
        loadComponent: () => import('./journeys/approvals/approvals.component').then((m) => m.ApprovalsComponent)
      },
      {
        path: 'admin', canActivate: [permissionGuard], data: { permission: 'canViewAdmin' },
        loadComponent: () => import('./journeys/admin/admin.component').then((m) => m.AdminComponent)
      },
      { path: 'forbidden', loadComponent: () => import('./journeys/forbidden/forbidden.component').then((m) => m.ForbiddenComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
