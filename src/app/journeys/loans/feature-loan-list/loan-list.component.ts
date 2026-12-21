import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { ShortIdPipe } from '../../../shared/format.pipes';
import { IconComponent } from '../../../shared/icon.component';
import { PagerComponent, lastValidPage, pageFromQuery } from '../../../shared/pager.component';
import { StatusBadgeComponent } from '../../../shared/status-badge.component';
import { LoanPage, LoanStatus, STATUS_LABEL } from '../data-access/loan.models';
import { LoanService } from '../data-access/loan.service';

const SIZE = 10;

@Component({
  selector: 'app-loan-list',
  imports: [RouterLink, DatePipe, DecimalPipe, FormsModule, IconComponent, StatusBadgeComponent, ErrorAlertComponent, ShortIdPipe, PagerComponent],
  templateUrl: './loan-list.component.html',
  styleUrl: './loan-list.component.scss',
})
export class LoanListComponent {
  private readonly api = inject(LoanService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly label = STATUS_LABEL;
  protected readonly statuses = Object.keys(STATUS_LABEL) as LoanStatus[];
  protected readonly size = SIZE;
  protected status?: LoanStatus;
  protected page = 0;
  protected readonly data = signal<LoanPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ErrorEnvelope | null>(null);

  constructor() {
    // Khoi phuc trang + bo loc tu URL (F5 / quay lai tu man chi tiet khong mat vi tri)
    const q = this.route.snapshot.queryParamMap;
    const st = q.get('status') as LoanStatus | null;
    this.status = st && st in STATUS_LABEL ? st : undefined;
    this.load(pageFromQuery(q.get('page')));
  }

  filter(): void { this.load(0); }

  load(page: number): void {
    this.page = page;
    this.syncUrl();
    this.error.set(null);
    this.loading.set(true);
    this.api.list(page, SIZE, this.status).subscribe({
      next: (d) => {
        // ?page= vuot qua trang cuoi -> nhay ve trang cuoi
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) { this.load(fix); return; }
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => { this.error.set(toEnvelope(e)); this.loading.set(false); },
    });
  }

  private syncUrl(): void {
    const queryParams = { page: this.page > 0 ? this.page + 1 : null, status: this.status ?? null };
    this.api.lastListQuery.set(Object.fromEntries(Object.entries(queryParams).filter(([, v]) => v != null)));
    this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
  }
}
