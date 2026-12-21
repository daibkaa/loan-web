import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HasPermissionDirective } from '../../../auth/has-permission.directive';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { IconComponent } from '../../../shared/icon.component';
import { StatusBadgeComponent } from '../../../shared/status-badge.component';
import { CANCELLABLE, DISBURSEMENT_LABEL, FAILURE_LABEL, IN_PROGRESS, LoanDetail, STATUS_LABEL } from '../data-access/loan.models';
import { LoanService } from '../data-access/loan.service';
import { ToastService } from '../../../core/toast.service';

@Component({
  selector: 'app-loan-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, HasPermissionDirective, IconComponent, StatusBadgeComponent, ErrorAlertComponent],
  templateUrl: './loan-detail.component.html',
  styleUrl: './loan-detail.component.scss',
})
export class LoanDetailComponent {
  readonly loanId = input.required<string>(); // tu route param (withComponentInputBinding)
  protected readonly api = inject(LoanService);
  private readonly toast = inject(ToastService);
  protected readonly label = STATUS_LABEL;
  protected readonly failure = FAILURE_LABEL;
  protected readonly disb = DISBURSEMENT_LABEL;
  protected readonly loan = signal<LoanDetail | null>(null);
  protected readonly error = signal<ErrorEnvelope | null>(null);
  protected readonly busy = signal(false);
  protected readonly loading = signal(false);
  protected readonly confirming = signal(false);

  /** Hồ sơ còn chạy (hoặc đã duyệt nhưng chưa giải ngân) -> tự làm mới mỗi 10s để khách thấy kết quả < 1 phút. */
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // Doi loanId (vd bam link tu man Thong bao khi dang o man chi tiet khac) -> nap lai
    effect(() => {
      this.loanId();
      untracked(() => { this.loan.set(null); this.confirming.set(false); this.load(); });
    });
    inject(DestroyRef).onDestroy(() => this.stopPolling());
  }

  private live(l: LoanDetail): boolean {
    return IN_PROGRESS.includes(l.status) || (l.status === 'APPROVED' && l.disbursementStatus === 'NONE');
  }

  private schedule(l: LoanDetail): void {
    this.stopPolling();
    if (this.live(l)) this.timer = setInterval(() => this.refresh(), 10_000);
  }

  private stopPolling(): void { if (this.timer) { clearInterval(this.timer); this.timer = undefined; } }

  /** Lam moi ngam: khong bao loi, khong hien skeleton. */
  private refresh(): void {
    if (this.busy() || this.confirming() || document.hidden) return;
    this.api.get(this.loanId()).subscribe({
      next: (l) => {
        const prev = this.loan()?.status;
        this.loan.set(l);
        if (prev && prev !== l.status) this.toast.show({ kind: 'info', title: `Hồ sơ chuyển sang: ${STATUS_LABEL[l.status]}` });
        this.schedule(l);
      },
      error: () => undefined,
    });
  }

  cancellable(l: LoanDetail): boolean { return CANCELLABLE.includes(l.status); }

  load(): void {
    this.error.set(null);
    this.loading.set(true);
    this.api.get(this.loanId()).subscribe({
      next: (l) => { this.loan.set(l); this.loading.set(false); this.schedule(l); },
      error: (e) => { this.error.set(toEnvelope(e)); this.loading.set(false); },
    });
  }

  cancel(): void {
    this.busy.set(true);
    this.error.set(null);
    this.api.cancel(this.loanId()).subscribe({
      next: (l) => { this.loan.set(l); this.busy.set(false); this.confirming.set(false); this.schedule(l); this.toast.success('Đã hủy hồ sơ', l.loanId); },
      // 409 INVALID_STATE: danh gia vua xong truoc (BR-13) -> nap lai trang thai that
      error: (e) => { this.error.set(toEnvelope(e)); this.busy.set(false); this.confirming.set(false); this.load(); },
    });
  }
}
