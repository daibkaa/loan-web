import { Component, input } from '@angular/core';
import { LoanStatus, STATUS_LABEL } from '../journeys/loans/data-access/loan.models';

/** Trang thai = nen + vien + chu (khong chi dua vao mau). */
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [attr.data-s]="status()">{{ label[status()] }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<LoanStatus>();
  protected readonly label = STATUS_LABEL;
}
