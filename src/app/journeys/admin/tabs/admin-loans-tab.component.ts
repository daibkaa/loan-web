import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { ShortIdPipe, TimeAgoPipe, VndShortPipe } from '../../../shared/format.pipes';
import { IconComponent } from '../../../shared/icon.component';
import { PagerComponent, lastValidPage } from '../../../shared/pager.component';
import { StatusBadgeComponent } from '../../../shared/status-badge.component';
import { STATUS_LABEL } from '../../loans/data-access/loan.models';
import {
  ADMIN_LOAN_STATUSES,
  AdminLoan,
  AdminLoanStatus,
  DISBURSEMENT_LABEL,
  Page,
} from '../data-access/admin.models';
import { AdminService } from '../data-access/admin.service';

const SIZE = 20;

/**
 * Tab "Ho so vay": doc read model cua Admin (admin-loans-client-api.yaml). Admin thay ca diem/khung
 * (BR-09 chi ap cho khach). Du lieu xay tu event nen doc duoc ca khi Loan Service dang chet.
 */
@Component({
  selector: 'app-admin-loans-tab',
  imports: [FormsModule, IconComponent, ErrorAlertComponent, PagerComponent, StatusBadgeComponent, ShortIdPipe,
    TimeAgoPipe, VndShortPipe],
  styleUrl: './admin-tab.scss',
  template: `
    <section class="card">
      <div class="toolbar">
        <form class="filters" (ngSubmit)="load(0)">
          <label class="sr-only" for="l-status">Lọc theo trạng thái</label>
          <select id="l-status" name="status" [(ngModel)]="status" (ngModelChange)="load(0)">
            <option value="">Mọi trạng thái</option>
            @for (s of statuses; track s) { <option [value]="s">{{ statusLabel[s] }}</option> }
          </select>
          <label class="sr-only" for="l-cust">Mã khách hàng</label>
          <input id="l-cust" name="customerId" [(ngModel)]="customerId" placeholder="Mã khách hàng (sub)…" maxlength="64" />
          <button class="btn" type="submit" [disabled]="loading()">Lọc</button>
          @if (status || customerId) {
            <button class="btn btn-ghost" type="button" (click)="clear()">Xóa lọc</button>
          }
        </form>
        <span class="spacer"></span>
        @if (data(); as d) { <span class="count">{{ d.page.totalElements }} hồ sơ</span> }
        <button class="btn btn-ghost" type="button" (click)="load(page)" [disabled]="loading()">
          <app-icon name="refresh" [size]="15" />Làm mới
        </button>
      </div>

      @if (error(); as e) {
        <div class="card-pad">
          @if (!e.handledGlobally) { <app-error-alert [error]="e" /> }
          @else { <p class="muted">Không tải được danh sách hồ sơ.</p> }
          <button class="btn" type="button" (click)="load(page)"><app-icon name="refresh" [size]="17" />Thử lại</button>
        </div>
      } @else if (loading() && !data()) {
        <div class="skeleton-list" aria-busy="true" aria-label="Đang tải hồ sơ">
          @for (i of [1, 2, 3, 4]; track i) { <div class="skeleton-row"></div> }
        </div>
      } @else if (data(); as d) {
        @if (d.items.length === 0) {
          <div class="empty">
            <app-icon name="file" [size]="38" />
            <h2>{{ status || customerId ? 'Không có hồ sơ phù hợp' : 'Read model chưa có hồ sơ nào' }}</h2>
            <p class="muted">Hồ sơ xuất hiện ở đây sau khi Admin nhận event đầu tiên của hồ sơ từ Kafka.</p>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Mã hồ sơ</th>
                  <th scope="col">Khách hàng</th>
                  <th scope="col">Số tiền</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Điểm / khung</th>
                  <th scope="col">Giải ngân</th>
                  <th scope="col">Event cuối</th>
                </tr>
              </thead>
              <tbody>
                @for (l of d.items; track l.loanId) {
                  <tr class="row-toggle" tabindex="0" [attr.aria-expanded]="openId() === l.loanId"
                      (click)="toggle(l.loanId)" (keydown.enter)="toggle(l.loanId)" (keydown.space)="$event.preventDefault(); toggle(l.loanId)">
                    <td><span class="id-cell mono" [title]="l.loanId">{{ l.loanId | shortId }}</span></td>
                    <td><span class="id-cell" [title]="l.customerId">{{ l.customerId | shortId }}</span></td>
                    <td class="nowrap">{{ l.amount | vndShort }}</td>
                    <td><app-status-badge [status]="l.status" /></td>
                    <td class="nowrap">
                      @if (l.score != null) {
                        <span class="score">{{ l.score }}</span> <span class="badge" [attr.data-band]="l.band">{{ l.band }}</span>
                      } @else { <span class="muted">—</span> }
                    </td>
                    <td>{{ disbursementLabel[l.disbursementStatus] }}</td>
                    <td>
                      <span class="mono">{{ l.lastEventType }}</span>
                      <span class="sub" [title]="l.lastEventAt">{{ l.lastEventAt | timeAgo }}</span>
                    </td>
                  </tr>
                  @if (openId() === l.loanId) {
                    <tr class="detail-row">
                      <td colspan="7">
                        <dl class="detail-grid">
                          <div><dt>Mã hồ sơ</dt><dd class="mono">{{ l.loanId }}</dd></div>
                          <div><dt>Khách hàng</dt><dd class="mono">{{ l.customerId }}</dd></div>
                          <div><dt>Mục đích</dt><dd>{{ l.purpose || '—' }}</dd></div>
                          <div><dt>Kỳ hạn</dt><dd>{{ l.termMonths ? l.termMonths + ' tháng' : '—' }}</dd></div>
                          <div><dt>Thu nhập khai báo</dt><dd>{{ l.declaredMonthlyIncome | vndShort }}</dd></div>
                          <div><dt>Gửi lúc</dt><dd>{{ l.submittedAt ? (l.submittedAt | timeAgo) : '—' }}</dd></div>
                          <div><dt>Bộ quy tắc</dt><dd>{{ l.ruleVersion || '—' }}</dd></div>
                          <div><dt>Quyết định</dt><dd>{{ l.decision ? statusLabel[l.decision] : '—' }}</dd></div>
                          <div><dt>Người quyết định</dt><dd class="mono">{{ l.decidedBy || '—' }}</dd></div>
                          @if (l.rejectionReason) { <div><dt>Lý do từ chối</dt><dd>{{ l.rejectionReason }}</dd></div> }
                          @if (l.failureReason) { <div><dt>Lý do thất bại</dt><dd class="err-text">{{ l.failureReason }}</dd></div> }
                        </dl>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="d.page.page" [size]="size" [total]="d.page.totalElements" [disabled]="loading()" (pageChange)="load($event)" />
        }
      }
    </section>
  `,
})
export class AdminLoansTabComponent {
  private readonly api = inject(AdminService);

  protected readonly size = SIZE;
  protected readonly statuses = ADMIN_LOAN_STATUSES;
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly disbursementLabel = DISBURSEMENT_LABEL;

  protected status: AdminLoanStatus | '' = '';
  protected customerId = '';
  protected page = 0;
  protected readonly data = signal<Page<AdminLoan> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<ErrorEnvelope | null>(null);
  protected readonly openId = signal<string | null>(null);

  constructor() {
    this.load(0);
  }

  load(page = this.page): void {
    this.page = page;
    this.error.set(null);
    this.loading.set(true);
    this.api.listLoans(page, SIZE, this.status || undefined, this.customerId.trim() || undefined).subscribe({
      next: (d) => {
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) {
          this.load(fix);
          return;
        }
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(toEnvelope(e));
        this.loading.set(false);
      },
    });
  }

  clear(): void {
    this.status = '';
    this.customerId = '';
    this.load(0);
  }

  toggle(loanId: string): void {
    this.openId.update((v) => (v === loanId ? null : loanId));
  }
}
