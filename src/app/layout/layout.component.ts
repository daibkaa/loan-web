import { Component, DestroyRef, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { HasPermissionDirective } from '../auth/has-permission.directive';
import { IconComponent } from '../shared/icon.component';
import { NotificationService } from '../journeys/notifications/data-access/notification.service';

const ROLE_LABEL: Record<string, string> = { CUSTOMER: 'Khách hàng', OFFICER: 'Cán bộ tín dụng', ADMIN: 'Quản trị viên' };

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HasPermissionDirective, IconComponent],
  template: `
    <a class="skip-link" href="#main">Bỏ qua tới nội dung chính</a>
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <span class="brand-mark"><app-icon name="bank" [size]="18" /></span>
          <div class="brand-text">
            <span class="brand-eyebrow">ABBank</span>
            <span class="brand-name">Loan Origination</span>
          </div>
        </div>
        <nav aria-label="Điều hướng chính">
          <a *hasPermission="'canViewLoans'" routerLink="/loans" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page" title="Hồ sơ của tôi">
            <app-icon name="list" /><span>Hồ sơ của tôi</span></a>
          <a *hasPermission="'canSubmitLoan'" routerLink="/loans/new" routerLinkActive="active" ariaCurrentWhenActive="page" title="Gửi hồ sơ">
            <app-icon name="plus" /><span>Gửi hồ sơ</span></a>
          <a *hasPermission="'canViewNotifications'" routerLink="/notifications" routerLinkActive="active" ariaCurrentWhenActive="page" title="Thông báo"
            [attr.aria-label]="notif.unread() ? 'Thông báo, ' + notif.unread() + ' chưa đọc' : null">
            <app-icon name="bell" /><span>Thông báo</span>
            @if (notif.unread()) { <span class="nav-badge" aria-hidden="true">{{ notif.unread()! > 99 ? '99+' : notif.unread() }}</span> }</a>
          <a *hasPermission="'canViewApprovalQueue'" routerLink="/approvals" routerLinkActive="active" ariaCurrentWhenActive="page" title="Hàng chờ duyệt">
            <app-icon name="inbox" /><span>Hàng chờ duyệt</span></a>
          <a *hasPermission="'canViewAdmin'" routerLink="/admin" routerLinkActive="active" ariaCurrentWhenActive="page" title="Quản trị">
            <app-icon name="shield" /><span>Quản trị</span></a>
        </nav>
        <div class="account">
          <span class="avatar" aria-hidden="true">{{ initial() }}</span>
          <div class="account-text">
            <span class="account-name">{{ auth.username() }}</span>
            <span class="account-role">{{ roleText() }}</span>
          </div>
          <button class="icon-btn" type="button" (click)="auth.logout()" aria-label="Đăng xuất" title="Đăng xuất">
            <app-icon name="logout" [size]="18" /></button>
        </div>
      </aside>
      <main id="main" class="main" tabindex="-1"><router-outlet /></main>
    </div>
  `,
})
export class LayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly notif = inject(NotificationService);

  constructor() {
    // Badge "chua doc" cho khach hang: tai ngay + lam moi moi 60s (NFR: thay ket qua trong 1 phut)
    if (this.auth.has('canViewNotifications')) {
      this.notif.refreshUnread();
      const id = setInterval(() => this.notif.refreshUnread(), 60_000);
      inject(DestroyRef).onDestroy(() => clearInterval(id));
    }
  }
  protected readonly initial = computed(() => (this.auth.username() ?? '?').charAt(0).toUpperCase());
  protected readonly roleText = computed(() => this.auth.roles().map((r) => ROLE_LABEL[r] ?? r).join(', ') || 'Không có vai trò');
}
