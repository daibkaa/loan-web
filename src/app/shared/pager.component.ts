import { Component, computed, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

/**
 * Phan trang dung chung. Backend tra PageMeta {page (0-based), size, totalElements}
 * - KHONG co totalPages -> tinh o day.
 */
@Component({
  selector: 'app-pager',
  imports: [IconComponent],
  template: `
    @if (total() > 0) {
      <nav class="pager" aria-label="Phân trang">
        <span class="pager-info">Hiển thị <b>{{ from() }}–{{ to() }}</b> trong <b>{{ total() }}</b></span>
        @if (pages() > 1) {
          <div class="pager-nav">
            <button class="pg" type="button" [disabled]="page() === 0 || disabled()" (click)="go(page() - 1)" aria-label="Trang trước">
              <app-icon name="back" [size]="16" /></button>
            @for (p of items(); track $index) {
              @if (p === -1) { <span class="pg-gap" aria-hidden="true">…</span> }
              @else {
                <button class="pg" type="button" [class.on]="p === page()" [attr.aria-current]="p === page() ? 'page' : null"
                  [disabled]="disabled()" (click)="go(p)" [attr.aria-label]="'Trang ' + (p + 1)">{{ p + 1 }}</button>
              }
            }
            <button class="pg" type="button" [disabled]="page() + 1 >= pages() || disabled()" (click)="go(page() + 1)" aria-label="Trang sau">
              <app-icon name="chevronRight" [size]="16" /></button>
          </div>
        }
      </nav>
    }`,
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  readonly disabled = input(false);
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
  protected readonly from = computed(() => Math.min(this.total(), this.page() * this.size() + 1));
  protected readonly to = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));

  /** 0 … 4 5 [6] 7 8 … 19  (-1 = dau ba cham) */
  protected readonly items = computed(() => {
    const n = this.pages(), c = this.page();
    if (n <= 7) return Array.from({ length: n }, (_, i) => i);
    const set = new Set([0, n - 1, c - 1, c, c + 1].filter((x) => x >= 0 && x < n));
    if (c <= 3) [1, 2, 3, 4].forEach((x) => set.add(x));
    if (c >= n - 4) [n - 5, n - 4, n - 3, n - 2].forEach((x) => set.add(x));
    const sorted = [...set].sort((a, b) => a - b);
    const out: number[] = [];
    sorted.forEach((x, i) => { if (i && x - sorted[i - 1] > 1) out.push(-1); out.push(x); });
    return out;
  });

  protected go(p: number): void {
    if (p !== this.page() && p >= 0 && p < this.pages()) this.pageChange.emit(p);
  }
}

/** Trang hien tai vuot qua trang cuoi (vd du lieu vua bi xoa/loc) -> trang cuoi hop le, nguoc lai null. */
export function lastValidPage(page: number, size: number, total: number, itemsOnPage: number): number | null {
  if (itemsOnPage > 0 || page === 0 || total === 0) return null;
  return Math.max(0, Math.ceil(total / size) - 1);
}

/** Doc ?page= tu URL (1-based cho nguoi dung) -> 0-based. */
export function pageFromQuery(v: string | null): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 1 ? n - 1 : 0;
}
