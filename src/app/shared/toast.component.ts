import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-toasts',
  imports: [IconComponent],
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of svc.toasts(); track t.id) {
        <div class="toast" [attr.data-kind]="t.kind" [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
          <app-icon [name]="t.kind === 'error' ? 'alert' : 'check'" />
          <div class="toast-body">
            <p class="toast-title">{{ t.title }}</p>
            @if (t.detail) { <p class="toast-detail">{{ t.detail }}</p> }
          </div>
          <button class="toast-close" type="button" (click)="svc.dismiss(t.id)" aria-label="Đóng thông báo"><app-icon name="x" [size]="16" /></button>
        </div>
      }
    </div>`,
})
export class ToastsComponent {
  protected readonly svc = inject(ToastService);
}
