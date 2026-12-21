import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthService } from './auth.service';
import { Permission } from './permissions';

/** <a *hasPermission="'canSubmitLoan'">...</a> - an/hien theo role. */
@Directive({ selector: '[hasPermission]' })
export class HasPermissionDirective {
  readonly hasPermission = input.required<Permission>();
  private readonly auth = inject(AuthService);
  private readonly tpl = inject(TemplateRef);
  private readonly vcr = inject(ViewContainerRef);

  constructor() {
    effect(() => {
      this.auth.roles();
      this.vcr.clear();
      if (this.auth.has(this.hasPermission())) this.vcr.createEmbeddedView(this.tpl);
    });
  }
}
