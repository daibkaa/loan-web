import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ErrorEnvelope, toEnvelope } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import { ErrorAlertComponent } from '../../shared/error-alert.component';
import { ShortIdPipe, TimeAgoPipe } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { PagerComponent, lastValidPage, pageFromQuery } from '../../shared/pager.component';
import { AppNotification, NotificationPage, TYPE_META } from './data-access/notification.models';
import { NotificationService } from './data-access/notification.service';

const SIZE = 20;

/** Role CUSTOMER: hop thu thong bao ket qua ho so (notification-service, kenh MOCK_LOG). */
@Component({
  selector: 'app-notifications',
  imports: [DatePipe, RouterLink, IconComponent, ErrorAlertComponent, ShortIdPipe, TimeAgoPipe, PagerComponent],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.scss',
})
export class NotificationsComponent {
  protected readonly api = inject(NotificationService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly size = SIZE;
  protected readonly meta = TYPE_META;

  protected unreadOnly = false;
  protected page = 0;
  protected readonly data = signal<NotificationPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ErrorEnvelope | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    this.unreadOnly = q.get('filter') === 'unread';
    this.load(pageFromQuery(q.get('page')));
  }

  setFilter(unreadOnly: boolean): void {
    if (this.unreadOnly === unreadOnly) return;
    this.unreadOnly = unreadOnly;
    this.load(0);
  }

  load(page: number): void {
    this.page = page;
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true,
      queryParams: { page: page > 0 ? page + 1 : null, filter: this.unreadOnly ? 'unread' : null } });
    this.error.set(null);
    this.loading.set(true);
    this.api.list(page, SIZE, this.unreadOnly).subscribe({
      next: (d) => {
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) { this.load(fix); return; }
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => { this.error.set(toEnvelope(e)); this.loading.set(false); },
    });
  }

  /** Mo thong bao chua doc -> danh dau da doc (idempotent phia server). */
  markRead(n: AppNotification): void {
    if (n.readAt) return;
    this.api.markRead(n.notificationId).subscribe({
      next: (u) => { this.replace(u); if (this.unreadOnly) this.load(this.page); },
      error: (e) => { const env = toEnvelope(e); if (!env.handledGlobally) this.toast.error(env.message); },
    });
  }

  markAllOnPage(): void {
    const unread = this.data()?.items.filter((x) => !x.readAt) ?? [];
    if (!unread.length) return;
    this.busy.set(true);
    forkJoin(unread.map((x) => this.api.markRead(x.notificationId))).subscribe({
      next: (list) => {
        list.forEach((u) => this.replace(u));
        this.busy.set(false);
        if (this.unreadOnly) this.load(this.page);
      },
      error: (e) => {
        this.busy.set(false);
        const env = toEnvelope(e);
        if (!env.handledGlobally) this.toast.error(env.message);
        this.load(this.page);
      },
    });
  }

  private replace(u: AppNotification): void {
    this.data.update((d) => d && {
      ...d,
      items: d.items.map((x) => (x.notificationId === u.notificationId ? u : x)),
      unreadCount: this.api.unread() ?? d.unreadCount,
    });
  }

  hasUnread(d: NotificationPage): boolean { return d.items.some((x) => !x.readAt); }
}
