import { Component, inject } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-forbidden',
  imports: [IconComponent],
  templateUrl: './forbidden.component.html',
})
export class ForbiddenComponent {
  protected readonly auth = inject(AuthService);
}
