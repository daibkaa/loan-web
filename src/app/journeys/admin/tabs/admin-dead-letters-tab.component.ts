import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ToastService } from '../../../core/toast.service';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { ShortIdPipe, TimeAgoPipe } from '../../../shared/format.pipes';
import { IconComponent } from '../../../shared/icon.component';
import { PagerComponent, lastValidPage } from '../../../shared/pager.component';
import { DeadLetter, Page } from '../data-access/admin.models';
import { AdminService } from '../data-access/admin.service';

const SIZE = 20;
type ReplayedFilter = 'pending' | 'replayed' | 'all';

/** Ma loi replay -> loi giai thich than thien (thong diep goc van hien o toast detail). */
const REPLAY_ERROR: Record<string, string> = {
  LOAN_IN_TERMINAL_STATE: 'Hồ sơ đã ở trạng thái cuối (thất bại / đã hủy) — không gửi lại để tránh hồi sinh hồ sơ.',
  ALREADY_REPLAYED: 'Sự kiện này đã được gửi lại trước đó.',
  DEPENDENCY_UNAVAILABLE: 'Kafka chưa nhận message. Sự kiện vẫn ở trạng thái chưa gửi lại, có thể thử lại sau.',
};

/**
 * Tab "Su kien loi": message dang nam trong bon topic .DLT (admin-dead-letters-client-api.yaml).
 * Replay gui lai NGUYEN message vao topic goc, moi su kien chi mot lan.
 */
@Component({
  selector: 'app-admin-dead-letters-tab',
  imports: [FormsModule, IconComponent, ErrorAlertComponent, PagerComponent, ShortIdPipe, TimeAgoPipe],
  styleUrl: './admin-tab.scss',
  template: `
    <section class="card">
      <div class="toolbar">
        <form class="filters" (ngSubmit)="load(0)">
          <label class="sr-only" for="d-state">Lọc theo trạng thái gửi lại</label>
          <select id="d-state" name="state" [(ngModel)]="state" (ngModelChange)="load(0)">
            <option value="pending">Chưa gửi lại</option>
            <option value="replayed">Đã gửi lại</option>
            <option value="all">Tất cả</option>
          </select>
          <label class="sr-only" for="d-loan">Mã hồ sơ</label>
          <input id="d-loan" name="loanId" [(ngModel)]="loanId" placeholder="Mã hồ sơ LN-…" maxlength="32" />
          <button class="btn" type="submit" [disabled]="loading()">Lọc</button>
          @if (loanId) { <button class="btn btn-ghost" type="button" (click)="loanId = ''; load(0)">Xóa lọc</button> }
        </form>
        <span class="spacer"></span>
        @if (data(); as d) { <span class="count">{{ d.page.totalElements }} sự kiện</span> }
        <button class="btn btn-ghost" type="button" (click)="load(page)" [disabled]="loading()">
          <app-icon name="refresh" [size]="15" />Làm mới
        </button>
      </div>

      @if (error(); as e) {
        <div class="card-pad">
          @if (!e.handledGlobally) { <app-error-alert [error]="e" /> }
          @else { <p class="muted">Không tải được danh sách sự kiện lỗi.</p> }
          <button class="btn" type="button" (click)="load(page)"><app-icon name="refresh" [size]="17" />Thử lại</button>
        </div>
      } @else if (loading() && !data()) {
        <div class="skeleton-list" aria-busy="true" aria-label="Đang tải sự kiện lỗi">
          @for (i of [1, 2, 3]; track i) { <div class="skeleton-row"></div> }
        </div>
      } @else if (data(); as d) {
        @if (d.items.length === 0) {
          <div class="empty">
            <app-icon name="check" [size]="38" />
            <h2>{{ state === 'pending' ? 'Không có sự kiện lỗi đang chờ' : 'Không có sự kiện phù hợp' }}</h2>
            <p class="muted">Sự kiện chỉ vào đây khi consumer đã hết lượt retry (BR-14) hoặc message hỏng.</p>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Nhận lúc</th>
                  <th scope="col">Topic gốc</th>
                  <th scope="col">Loại event</th>
                  <th scope="col">Hồ sơ</th>
                  <th scope="col">Lỗi</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col" class="shrink"><span class="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                @for (x of d.items; track x.deadLetterId) {
                  <tr class="row-toggle" tabindex="0" [attr.aria-expanded]="openId() === x.deadLetterId"
                      (click)="toggle(x.deadLetterId)" (keydown.enter)="toggle(x.deadLetterId)">
                    <td class="nowrap" [title]="x.receivedAt">{{ x.receivedAt | timeAgo }}</td>
                    <td class="mono">{{ x.originalTopic }}</td>
                    <td class="mono">{{ x.eventType || '(không đọc được)' }}</td>
                    <td><span class="id-cell mono" [title]="x.loanId ?? ''">{{ x.loanId | shortId }}</span></td>
                    <td><span class="clamp-2 err-text" [title]="x.errorMessage ?? ''">{{ x.errorMessage || '—' }}</span></td>
                    <td>
                      <span class="badge" [attr.data-on]="!!x.replayedAt">{{ x.replayedAt ? 'Đã gửi lại' : 'Chưa gửi lại' }}</span>
                    </td>
                    <td class="shrink">
                      <div class="row-actions">
                        <button type="button" class="btn btn-sm btn-primary" [disabled]="!!x.replayedAt || busyId() === x.deadLetterId"
                                (click)="$event.stopPropagation(); askReplay(x)">
                          @if (busyId() === x.deadLetterId) { <span class="spinner" aria-hidden="true"></span> }
                          Gửi lại
                        </button>
                      </div>
                    </td>
                  </tr>
                  @if (openId() === x.deadLetterId) {
                    <tr class="detail-row">
                      <td colspan="7">
                        <dl class="detail-grid">
                          <div><dt>Topic DLT</dt><dd class="mono">{{ x.dltTopic }} · p{{ x.partition }} · offset {{ x.offset }}</dd></div>
                          <div><dt>Key</dt><dd class="mono">{{ x.messageKey || '—' }}</dd></div>
                          <div><dt>eventId</dt><dd class="mono">{{ x.eventId || '—' }}</dd></div>
                          @if (x.replayedAt) { <div><dt>Gửi lại bởi</dt><dd class="mono">{{ x.replayedBy }} · {{ x.replayedAt | timeAgo }}</dd></div> }
                        </dl>
                        @if (x.errorMessage) { <p class="err-text">{{ x.errorMessage }}</p> }
                        <pre class="payload mono" aria-label="Nội dung message gốc">{{ pretty(x.payload) }}</pre>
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

    <dialog #replayDialog class="modal modal-sm" role="alertdialog" aria-labelledby="replay-title" aria-describedby="replay-desc"
            (cancel)="$event.preventDefault(); closeReplay()" (click)="onBackdrop($event)">
      @if (confirm(); as x) {
        <div class="modal-head">
          <div>
            <h2 id="replay-title">Gửi lại sự kiện?</h2>
            <p class="subtitle"><span class="mono">{{ x.eventType || 'message hỏng' }}</span> → <span class="mono">{{ x.originalTopic }}</span></p>
          </div>
          <button class="modal-close" type="button" (click)="closeReplay()" [disabled]="busyId() === x.deadLetterId" aria-label="Đóng hộp thoại">
            <app-icon name="x" [size]="18" />
          </button>
        </div>
        <div class="modal-body">
          <p id="replay-desc" class="note">
            Gửi lại nguyên message (cùng key, cùng eventId) vào topic gốc. Mỗi sự kiện chỉ gửi lại được một lần.
            Nếu hồ sơ <span class="mono">{{ x.loanId || '—' }}</span> đã thất bại hoặc đã hủy, hệ thống sẽ từ chối.
          </p>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" (click)="closeReplay()" [disabled]="busyId() === x.deadLetterId">Hủy</button>
          <button type="button" class="btn btn-primary" (click)="replay(x)" [disabled]="busyId() === x.deadLetterId">
            @if (busyId() === x.deadLetterId) { <span class="spinner" aria-hidden="true"></span>Đang gửi… } @else { Gửi lại }
          </button>
        </div>
      }
    </dialog>
  `,
})
export class AdminDeadLettersTabComponent {
  private readonly api = inject(AdminService);
  private readonly toast = inject(ToastService);

  @ViewChild('replayDialog') private replayDialog?: ElementRef<HTMLDialogElement>;

  protected readonly size = SIZE;
  protected state: ReplayedFilter = 'pending';
  protected loanId = '';
  protected page = 0;
  protected readonly data = signal<Page<DeadLetter> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<ErrorEnvelope | null>(null);
  protected readonly openId = signal<number | null>(null);
  protected readonly confirm = signal<DeadLetter | null>(null);
  protected readonly busyId = signal<number | null>(null);

  constructor() {
    this.load(0);
  }

  load(page = this.page): void {
    this.page = page;
    this.error.set(null);
    this.loading.set(true);
    const replayed = this.state === 'all' ? undefined : this.state === 'replayed';
    this.api.listDeadLetters(page, SIZE, replayed, this.loanId.trim() || undefined).subscribe({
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

  toggle(id: number): void {
    this.openId.update((v) => (v === id ? null : id));
  }

  askReplay(x: DeadLetter): void {
    this.confirm.set(x);
    const dlg = this.replayDialog?.nativeElement;
    if (dlg && !dlg.open) dlg.showModal();
  }

  closeReplay(): void {
    const x = this.confirm();
    if (x && this.busyId() === x.deadLetterId) return;
    this.confirm.set(null);
    const dlg = this.replayDialog?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.replayDialog?.nativeElement) this.closeReplay();
  }

  replay(x: DeadLetter): void {
    this.busyId.set(x.deadLetterId);
    this.api.replayDeadLetter(x.deadLetterId).subscribe({
      next: (r) => {
        this.busyId.set(null);
        this.closeReplay();
        this.toast.success(`Đã gửi lại sự kiện vào ${r.originalTopic}`);
        this.load(this.page);
      },
      error: (e) => {
        this.busyId.set(null);
        this.closeReplay();
        const env = toEnvelope(e);
        if (!env.handledGlobally) this.toast.error(REPLAY_ERROR[env.code] ?? env.message, `Mã lỗi ${env.code}`);
        this.load(this.page); // trang thai co the da doi (vd admin khac vua gui lai)
      },
    });
  }

  protected pretty(payload: string): string {
    try {
      return JSON.stringify(JSON.parse(payload), null, 2);
    } catch {
      return payload; // message hong: hien nguyen van
    }
  }
}
