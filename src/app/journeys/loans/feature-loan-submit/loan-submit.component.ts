import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ValidationErrors, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { IconComponent } from '../../../shared/icon.component';
import { FIELD_LABEL } from '../data-access/loan.models';
import { LoanService } from '../data-access/loan.service';
import { ToastService } from '../../../core/toast.service';

/** Muc dich chi toan dau cach thi khong tinh la du 10 ky tu (web gui ban da trim). */
const noBlank = (c: AbstractControl): ValidationErrors | null =>
  typeof c.value === 'string' && c.value.length > 0 && c.value.trim().length < 10 ? { minlength: { requiredLength: 10 } } : null;

type Field = 'amount' | 'termMonths' | 'declaredMonthlyIncome' | 'purpose';

@Component({
  selector: 'app-loan-submit',
  imports: [ReactiveFormsModule, DecimalPipe, RouterLink, IconComponent, ErrorAlertComponent],
  templateUrl: './loan-submit.component.html',
  styleUrl: './loan-submit.component.scss',
})
export class LoanSubmitComponent {
  private readonly api = inject(LoanService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  protected readonly labels = FIELD_LABEL;
  protected readonly busy = signal(false);
  protected readonly error = signal<ErrorEnvelope | null>(null);
  /** Loi validate tu server (BR-02) gan vao tung truong. */
  private readonly serverErr = signal<Partial<Record<Field, string>>>({});
  /** Giu nguyen key cho den khi gui thanh cong -> bam lai sau loi mang khong tao ho so trung (BR-10). */
  private idempotencyKey = crypto.randomUUID();

  protected readonly form = inject(NonNullableFormBuilder).group({
    amount: [180_000_000, [Validators.required, Validators.min(10_000_000), Validators.max(2_000_000_000), Validators.pattern(/^\d+$/)]],
    termMonths: [12, [Validators.required, Validators.min(6), Validators.max(60), Validators.pattern(/^\d+$/)]],
    declaredMonthlyIncome: [100_000_000, [Validators.required, Validators.min(5_000_000), Validators.max(500_000_000), Validators.pattern(/^\d+$/)]],
    purpose: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500), noBlank]],
  });

  bad(f: Field): boolean {
    const c = this.form.controls[f];
    return (c.invalid && c.touched) || !!this.serverErr()[f];
  }

  msg(f: Field): string {
    const e = this.form.controls[f].errors;
    if (e?.['required']) return 'Vui lòng nhập trường này';
    if (e?.['min']) return `Tối thiểu ${e['min'].min.toLocaleString('vi-VN')}`;
    if (e?.['max']) return `Tối đa ${e['max'].max.toLocaleString('vi-VN')}`;
    if (e?.['pattern']) return 'Chỉ nhập số nguyên, không có phần thập phân';
    if (e?.['minlength']) return `Cần ít nhất ${e['minlength'].requiredLength} ký tự`;
    if (e?.['maxlength']) return `Tối đa ${e['maxlength'].requiredLength} ký tự`;
    return this.serverErr()[f] ?? '';
  }

  submit(): void {
    this.serverErr.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const v = this.form.getRawValue();
    this.api.submit({ ...v, purpose: v.purpose.trim(), currency: 'VND' }, this.idempotencyKey).subscribe({
      next: (loan) => {
        this.idempotencyKey = crypto.randomUUID();
        this.toast.success('Đã gửi hồ sơ', 'Hồ sơ đang được đánh giá, kết quả sẽ có sau vài phút.');
        this.router.navigate(['/loans', loan.loanId]);
      },
      error: (err) => {
        const env = toEnvelope(err);
        this.busy.set(false);
        this.error.set(env);
        const map: Partial<Record<Field, string>> = {};
        env.fieldErrors?.forEach((x) => (map[x.field as Field] = x.reason));
        this.serverErr.set(map);
        setTimeout(() => this.summary()?.nativeElement.querySelector<HTMLElement>('[role=alert]')?.focus());
      },
    });
  }
}
