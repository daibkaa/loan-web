import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorEnvelope, toEnvelope } from '../../../core/api-error';
import { ErrorAlertComponent } from '../../../shared/error-alert.component';
import { ShortIdPipe, TimeAgoPipe } from '../../../shared/format.pipes';
import { IconComponent } from '../../../shared/icon.component';
import { PagerComponent, lastValidPage } from '../../../shared/pager.component';
import { Page, ROLE_LABEL, RoleChange } from '../data-access/admin.models';
import { AdminService } from '../data-access/admin.service';

const SIZE = 20;

/** Tab "Nhat ky phan quyen": role_change_log chi INSERT (admin-users-client-api.yaml, GET /role-changes). */
@Component({
  selector: 'app-admin-role-changes-tab',
  imports: [FormsModule, IconComponent, ErrorAlertComponent, PagerComponent, ShortIdPipe, TimeAgoPipe],
  styleUrl: './admin-tab.scss',
  template: `
    <section class="card">
      <div class="toolbar">
        <form class="filters" (ngSubmit)="load(0)">
          <label class="sr-only" for="r-user">Mã tài khoản</label>
          <input id="r-user" name="userId" [(ngModel)]="userId" placeholder="Mã tài khoản (userId)…" maxlength="64" />
          <button class="btn" type="submit" [disabled]="loading()">Lọc</button>
          @if (userId) { <button class="btn btn-ghost" type="button" (click)="userId = ''; load(0)">Xóa lọc</button> }
        </form>
        <span class="spacer"></span>
        @if (data(); as d) { <span class="count">{{ d.page.totalElements }} thay đổi</span> }
        <button class="btn btn-ghost" type="button" (click)="load(page)" [disabled]="loading()">
          <app-icon name="refresh" [size]="15" />Làm mới
        </button>
      </div>
      <p class="note card-pad">
        Nhật ký chỉ ghi thêm, không sửa hay xóa được. Yêu cầu cấp quyền bị từ chối vì vi phạm BR-07 không được ghi.
        Cấp / thu hồi quyền ở tab “Người dùng”.
      </p>

      @if (error(); as e) {
        <div class="card-pad">
          @if (!e.handledGlobally) { <app-error-alert [error]="e" /> }
          @else { <p class="muted">Không tải được nhật ký phân quyền.</p> }
          <button class="btn" type="button" (click)="load(page)"><app-icon name="refresh" [size]="17" />Thử lại</button>
        </div>
      } @else if (loading() && !data()) {
        <div class="skeleton-list" aria-busy="true" aria-label="Đang tải nhật ký">
          @for (i of [1, 2, 3]; track i) { <div class="skeleton-row"></div> }
        </div>
      } @else if (data(); as d) {
        @if (d.items.length === 0) {
          <div class="empty">
            <app-icon name="shield" [size]="38" />
            <h2>Chưa có thay đổi quyền nào</h2>
          </div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Thời điểm</th>
                  <th scope="col">Hành động</th>
                  <th scope="col">Vai trò</th>
                  <th scope="col">Tài khoản</th>
                  <th scope="col">Người thực hiện</th>
                </tr>
              </thead>
              <tbody>
                @for (c of d.items; track c.id) {
                  <tr>
                    <td class="nowrap" [title]="c.changedAt">{{ c.changedAt | timeAgo }}</td>
                    <td><span class="act-tag" [attr.data-a]="c.action">{{ c.action === 'GRANT' ? 'Cấp' : 'Thu hồi' }}</span></td>
                    <td><span class="role-tag" [attr.data-role]="c.role">{{ roleLabel[c.role] }}</span></td>
                    <td><button type="button" class="btn btn-ghost btn-sm id-cell mono" [title]="'Lọc theo ' + c.targetUserId"
                                (click)="userId = c.targetUserId; load(0)">{{ c.targetUserId | shortId }}</button></td>
                    <td><span class="id-cell mono" [title]="c.actor">{{ c.actor | shortId }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="d.page.page" [size]="size" [total]="d.page.totalElements" [disabled]="loading()" (pageChange)="load($event)" />
        }
      }
    </section>
  `,
})
export class AdminRoleChangesTabComponent implements OnInit {
  private readonly api = inject(AdminService);

  /** Mo tab tu nut "Nhat ky" o tab Nguoi dung -> loc san theo tai khoan do. */
  readonly initialUserId = input<string>('');

  protected readonly size = SIZE;
  protected readonly roleLabel = ROLE_LABEL;
  protected userId = '';
  protected page = 0;
  protected readonly data = signal<Page<RoleChange> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<ErrorEnvelope | null>(null);

  ngOnInit(): void {
    this.userId = this.initialUserId();
    this.load(0);
  }

  load(page = this.page): void {
    this.page = page;
    this.error.set(null);
    this.loading.set(true);
    this.api.listRoleChanges(page, SIZE, this.userId.trim() || undefined).subscribe({
      next: (d) => {
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) {
          this.load(fix);
          return;
        }
        this.data.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(toEnvelope(e));
        this.loading.set(false);
      },
    });
  }
}
