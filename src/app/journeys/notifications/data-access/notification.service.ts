import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AppNotification, NotificationPage } from './notification.models';

/** Goi notification-service /client-api/v1/notifications. Giu unreadCount de sidebar hien badge. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.clientApiRoot}/notifications`;

  /** So thong bao chua doc (null = chua tai). */
  readonly unread = signal<number | null>(null);

  list(page = 0, size = 20, unreadOnly = false) {
    const params = new HttpParams().set('page', page).set('size', size).set('unreadOnly', unreadOnly);
    return this.http.get<NotificationPage>(this.base, { params }).pipe(tap((p) => this.unread.set(p.unreadCount)));
  }

  /** Chi lay unreadCount (size=1) cho badge. Loi thi bo qua, khong lam phien nguoi dung. */
  refreshUnread(): void {
    this.list(0, 1).subscribe({ error: () => undefined });
  }

  markRead(id: string) {
    return this.http.put<AppNotification>(`${this.base}/${id}/read`, null).pipe(
      tap(() => this.unread.update((n) => (n == null ? n : Math.max(0, n - 1)))),
    );
  }
}
