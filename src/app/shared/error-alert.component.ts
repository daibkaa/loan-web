import { Component, input } from '@angular/core';
import { ErrorEnvelope } from '../core/api-error';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-error-alert',
  imports: [IconComponent],
  template: `
    <div class="alert" role="alert" tabindex="-1">
      <app-icon name="alert" />
      <div>
        <p class="alert-title">{{ error().message }}</p>
        @if (error().fieldErrors?.length) {
          <ul>@for (f of error().fieldErrors; track f.field) { <li><b>{{ fieldLabels()[f.field] ?? f.field }}</b>: {{ f.reason }}</li> }</ul>
        }
        <p class="alert-meta">Mã lỗi {{ error().code }} · Mã tra cứu {{ error().traceId }}</p>
      </div>
    </div>`,
})
export class ErrorAlertComponent {
  readonly error = input.required<ErrorEnvelope>();
  readonly fieldLabels = input<Partial<Record<string, string>>>({});
}
