import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ErrorEnvelope, toEnvelope } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import { ErrorAlertComponent } from '../../shared/error-alert.component';
import { ShortIdPipe, TimeAgoPipe, VndShortPipe } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { PagerComponent, lastValidPage, pageFromQuery } from '../../shared/pager.component';
import { BAND_LABEL, QueueItem, QueueItemPage, ScoreBand } from './data-access/approval.models';
import { ApprovalService } from './data-access/approval.service';

const SIZE = 20;

/** Dang mo form quyet dinh cho mot ho so. key giu nguyen khi bam lai (idempotent). */
interface Pending { loanId: string; decision: 'APPROVED' | 'REJECTED'; reason: string; key: string; }

/** Role OFFICER: hang cho duyet (approval-service). */
@Component({
  selector: 'app-approvals',
  imports: [FormsModule, DatePipe, DecimalPipe, IconComponent, ErrorAlertComponent, ShortIdPipe, TimeAgoPipe, VndShortPipe, PagerComponent],
  templateUrl: './approvals.component.html',
  styleUrl: './approvals.component.scss',
})
export class ApprovalsComponent {
  private readonly api = inject(ApprovalService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly size = SIZE;

  protected readonly bandLabel = BAND_LABEL;
  protected readonly bands = Object.keys(BAND_LABEL) as ScoreBand[];
  protected band?: ScoreBand;
  protected page = 0;
  protected readonly data = signal<QueueItemPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ErrorEnvelope | null>(null);

  protected readonly pending = signal<Pending | null>(null);
  protected readonly submitting = signal(false);
  protected readonly decideError = signal<ErrorEnvelope | null>(null);
  protected readonly fieldLabels = { rejectionReason: 'Lý do từ chối', decision: 'Quyết định' };

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    const b = q.get('band') as ScoreBand | null;
    this.band = b && b in BAND_LABEL ? b : undefined;
    this.load(pageFromQuery(q.get('page')));
  }

  load(page: number, silent = false): void {
    this.page = page;
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true,
      queryParams: { page: page > 0 ? page + 1 : null, band: this.band ?? null } });
    if (!silent) { this.error.set(null); this.loading.set(true); }
    this.api.queue(page, SIZE, this.band).subscribe({
      next: (d) => {
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) { this.load(fix, silent); return; }
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => { if (!silent) this.error.set(toEnvelope(e)); this.loading.set(false); },
    });
  }

  open(item: QueueItem, decision: 'APPROVED' | 'REJECTED'): void {
    this.decideError.set(null);
    this.pending.set({ loanId: item.loanId, decision, reason: '', key: crypto.randomUUID() });
  }

  cancel(): void { this.pending.set(null); this.decideError.set(null); }

  reasonValid(p: Pending): boolean {
    const n = p.reason.trim().length;
    return p.decision === 'APPROVED' || (n >= 10 && n <= 500);
  }

  submit(): void {
    const p = this.pending();
    if (!p || !this.reasonValid(p)) return;
    this.submitting.set(true);
    this.decideError.set(null);
    const body = p.decision === 'REJECTED' ? { decision: p.decision, rejectionReason: p.reason.trim() } : { decision: p.decision };
    this.api.decide(p.loanId, body, p.key).subscribe({
      next: (d) => {
        this.submitting.set(false);
        this.pending.set(null);
        this.removeRow(p.loanId);
        this.toast.success(d.decision === 'APPROVED' ? 'Đã phê duyệt hồ sơ' : 'Đã từ chối hồ sơ', p.loanId);
      },
      error: (e) => {
        this.submitting.set(false);
        const env = toEnvelope(e);
        // Hai can bo bam cung luc / ho so da bi huy -> bo khoi hang cho
        if (env.status === 409) {
          this.pending.set(null);
          this.removeRow(p.loanId);
          this.toast.error(env.message, `Mã lỗi ${env.code}`);
          return;
        }
        this.decideError.set(env);
      },
    });
  }

  /** Bo dong vua quyet dinh ngay lap tuc, roi nap lai ngam trang hien tai (cac dong trang sau don len). */
  private removeRow(loanId: string): void {
    this.data.update((d) => d && {
      ...d,
      items: d.items.filter((x) => x.loanId !== loanId),
      page: { ...d.page, totalElements: Math.max(0, d.page.totalElements - 1) },
    });
    this.load(this.page, true);
  }

}
