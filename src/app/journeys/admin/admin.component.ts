import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ErrorEnvelope, toEnvelope } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import { ErrorAlertComponent } from '../../shared/error-alert.component';
import { ShortIdPipe } from '../../shared/format.pipes';
import { IconComponent } from '../../shared/icon.component';
import { PagerComponent, lastValidPage, pageFromQuery } from '../../shared/pager.component';
import { CreateUserRequest, Page, ROLE_LABEL, ROLES, Role, User } from './data-access/admin.models';
import { AdminService } from './data-access/admin.service';
import { AdminDeadLettersTabComponent } from './tabs/admin-dead-letters-tab.component';
import { AdminLoansTabComponent } from './tabs/admin-loans-tab.component';
import { AdminRoleChangesTabComponent } from './tabs/admin-role-changes-tab.component';

export type AdminTab = 'users' | 'loans' | 'deadLetters' | 'roleChanges';

interface TabDef {
  id: AdminTab;
  label: string;
}

const TABS: TabDef[] = [
  { id: 'users', label: 'Người dùng' },
  { id: 'loans', label: 'Hồ sơ vay' },
  { id: 'deadLetters', label: 'Sự kiện lỗi' },
  { id: 'roleChanges', label: 'Nhật ký phân quyền' },
];

/** BR-07: ADMIN va OFFICER khong cung tren mot tai khoan. */
const CONFLICT: Partial<Record<Role, Role>> = { ADMIN: 'OFFICER', OFFICER: 'ADMIN' };

const SIZE = 20;

/**
 * Role ADMIN: tai khoan + phan quyen (admin-users), read model ho so (admin-loans),
 * su kien loi .DLT va replay (admin-dead-letters). Moi tab ngoai "Nguoi dung" la mot component rieng.
 */
@Component({
  selector: 'app-admin',
  imports: [FormsModule, ReactiveFormsModule, IconComponent, ErrorAlertComponent, ShortIdPipe, PagerComponent,
    AdminLoansTabComponent, AdminDeadLettersTabComponent, AdminRoleChangesTabComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent {
  private readonly api = inject(AdminService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('createDialog') private createDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('disableDialog') private disableDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('rolesDialog') private rolesDialog?: ElementRef<HTMLDialogElement>;

  protected readonly size = SIZE;
  protected readonly roles = ROLES;
  protected readonly roleLabel = ROLE_LABEL;
  protected readonly tabs = TABS;
  protected readonly tab = signal<AdminTab>('users');
  /** Tai khoan duoc loc san khi mo tab nhat ky tu nut "Nhat ky" o tab Nguoi dung. */
  protected readonly roleLogUserId = signal('');

  // Hop thoai phan quyen
  protected readonly rolesTarget = signal<User | null>(null);
  protected readonly roleBusy = signal<Role | null>(null);

  // Danh sach nguoi dung
  protected search = '';
  protected page = 0;
  protected readonly usersData = signal<Page<User> | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<ErrorEnvelope | null>(null);

  // Thao tac tren dong + xac nhan vo hieu hoa
  protected readonly busyUserId = signal<string | null>(null);
  protected readonly confirmDisable = signal<User | null>(null);

  // Modal tao tai khoan
  protected readonly dialogOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly createError = signal<ErrorEnvelope | null>(null);
  protected readonly selectedRoles = signal<Role[]>(['CUSTOMER']);
  protected readonly roleConflict = computed(
    () => this.selectedRoles().includes('ADMIN') && this.selectedRoles().includes('OFFICER'),
  );
  protected readonly fieldLabels: Record<string, string> = {
    username: 'Tên đăng nhập',
    email: 'Email',
    fullName: 'Họ tên',
    phone: 'Số điện thoại',
    initialPassword: 'Mật khẩu ban đầu',
    roles: 'Vai trò',
  };

  protected readonly createForm = this.fb.group({
    username: ['', [Validators.required, Validators.pattern(/^[a-z0-9._-]{3,50}$/)]],
    fullName: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.pattern(/^$|^0[0-9]{9}$/)]],
    initialPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    const rawTab = q.get('tab') as AdminTab | null;
    const initialTab = rawTab && this.tabs.some((x) => x.id === rawTab) ? rawTab : 'users';
    this.search = q.get('search') ?? '';
    this.page = pageFromQuery(q.get('page'));
    this.tab.set(initialTab);
    if (initialTab === 'users') {
      this.loadUsers(this.page);
    }
  }

  selectTab(t: AdminTab): void {
    this.tab.set(t);
    this.syncUrl(t, this.page);
    if (t === 'users' && !this.usersData() && !this.loading()) {
      this.loadUsers(0);
    }
  }

  loadUsers(page = this.page): void {
    this.page = page;
    this.closeDisableDialog();
    this.syncUrl('users', page);
    this.loadError.set(null);
    this.loading.set(true);
    const keyword = this.search.trim() || undefined;

    this.api.listUsers(page, SIZE, keyword).subscribe({
      next: (d) => {
        const fix = lastValidPage(page, SIZE, d.page.totalElements, d.items.length);
        if (fix !== null) {
          this.loadUsers(fix);
          return;
        }
        this.usersData.set(d);
        this.loading.set(false);
      },
      error: (e) => {
        this.loadError.set(toEnvelope(e));
        this.loading.set(false);
      },
    });
  }

  clearSearch(): void {
    this.search = '';
    this.loadUsers(0);
  }

  // ---------- Kich hoat / Vo hieu hoa ----------

  requestStatusChange(u: User): void {
    if (u.enabled) {
      this.confirmDisable.set(u);
      const dlg = this.disableDialog?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
      return;
    }
    this.applyStatusChange(u, true);
  }

  cancelDisable(): void {
    const target = this.confirmDisable();
    if (target && this.busyUserId() === target.userId) return;
    this.closeDisableDialog();
  }

  onDisableBackdropClick(event: MouseEvent): void {
    if (event.target === this.disableDialog?.nativeElement) {
      this.cancelDisable();
    }
  }

  confirmDisableUser(): void {
    const target = this.confirmDisable();
    if (!target) return;
    this.applyStatusChange(target, false);
  }

  private closeDisableDialog(): void {
    this.confirmDisable.set(null);
    const dlg = this.disableDialog?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  private applyStatusChange(u: User, enabled: boolean): void {
    this.busyUserId.set(u.userId);
    this.api.setUserStatus(u.userId, enabled).subscribe({
      next: (updated) => {
        this.usersData.update((d) =>
          d ? { ...d, items: d.items.map((x) => (x.userId === updated.userId ? updated : x)) } : d,
        );
        this.busyUserId.set(null);
        this.closeDisableDialog();
        this.toast.success(enabled ? `Đã kích hoạt ${u.username}` : `Đã vô hiệu hóa ${u.username}`);
      },
      error: (e) => {
        this.busyUserId.set(null);
        const env = toEnvelope(e);
        if (!env.handledGlobally) this.toast.error(env.message, `Mã lỗi ${env.code}`);
      },
    });
  }

  // ---------- Phan quyen (cap / thu hoi tung vai tro) ----------

  openRoles(u: User): void {
    this.rolesTarget.set(u);
    const dlg = this.rolesDialog?.nativeElement;
    if (dlg && !dlg.open) dlg.showModal();
  }

  closeRoles(): void {
    if (this.roleBusy()) return;
    this.rolesTarget.set(null);
    const dlg = this.rolesDialog?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  onRolesBackdropClick(event: MouseEvent): void {
    if (event.target === this.rolesDialog?.nativeElement) this.closeRoles();
  }

  /** Vai tro bi chan phia giao dien vi BR-07 (server van kiem tra lai). */
  protected blockedBy(u: User, r: Role): Role | null {
    const other = CONFLICT[r];
    return other && !u.roles.includes(r) && u.roles.includes(other) ? other : null;
  }

  toggleUserRole(r: Role): void {
    const u = this.rolesTarget();
    if (!u || this.roleBusy() || this.blockedBy(u, r)) return;
    const revoke = u.roles.includes(r);
    this.roleBusy.set(r);
    const call = revoke ? this.api.revokeRole(u.userId, r) : this.api.grantRole(u.userId, r);
    call.subscribe({
      next: (updated) => {
        this.roleBusy.set(null);
        this.rolesTarget.set(updated);
        this.usersData.update((d) =>
          d ? { ...d, items: d.items.map((x) => (x.userId === updated.userId ? updated : x)) } : d,
        );
        this.toast.success(`${revoke ? 'Đã thu hồi' : 'Đã cấp'} vai trò ${ROLE_LABEL[r]} cho ${u.username}`);
      },
      error: (e) => {
        this.roleBusy.set(null);
        const env = toEnvelope(e);
        if (!env.handledGlobally) {
          const msg = env.code === 'ROLE_CONFLICT'
            ? 'Không thể giữ đồng thời Quản trị và Cán bộ (BR-07).' : env.message;
          this.toast.error(msg, `Mã lỗi ${env.code}`);
        }
      },
    });
  }

  openRoleLog(u: User): void {
    this.roleLogUserId.set(u.userId);
    this.selectTab('roleChanges');
  }

  selectRoleChangesTab(): void {
    this.roleLogUserId.set('');
    this.selectTab('roleChanges');
  }

  // ---------- Modal tao tai khoan ----------

  openCreate(): void {
    this.createForm.reset({ username: '', fullName: '', email: '', phone: '', initialPassword: '' });
    this.selectedRoles.set(['CUSTOMER']);
    this.submitted.set(false);
    this.showPassword.set(false);
    this.createError.set(null);
    this.dialogOpen.set(true);
    const dlg = this.createDialog?.nativeElement;
    if (dlg && !dlg.open) dlg.showModal();
  }

  closeCreate(): void {
    if (this.creating()) return;
    this.dialogOpen.set(false);
    const dlg = this.createDialog?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.createDialog?.nativeElement) {
      this.closeCreate();
    }
  }

  toggleFormRole(r: Role): void {
    const current = new Set(this.selectedRoles());
    if (current.has(r)) current.delete(r);
    else current.add(r);
    this.selectedRoles.set(ROLES.filter((x) => current.has(x)));
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected bad(name: keyof typeof this.createForm.controls): boolean {
    const c = this.createForm.controls[name];
    return c.invalid && (c.touched || c.dirty || this.submitted());
  }

  protected msg(name: keyof typeof this.createForm.controls): string {
    const e = this.createForm.controls[name].errors;
    if (!e) return '';
    if (e['required']) return 'Trường này bắt buộc nhập.';
    if (e['email']) return 'Email không đúng định dạng.';
    if (e['minlength']) return 'Mật khẩu tối thiểu 8 ký tự.';
    if (e['maxlength']) return 'Vượt quá độ dài cho phép.';
    if (e['pattern']) {
      if (name === 'username') return 'Chỉ dùng 3–50 ký tự chữ thường a–z, số 0–9 và dấu . _ -';
      if (name === 'phone') return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng số 0.';
    }
    return 'Giá trị chưa hợp lệ.';
  }

  create(): void {
    this.submitted.set(true);
    this.createForm.markAllAsTouched();

    const roles = this.selectedRoles();
    if (this.createForm.invalid || roles.length === 0 || this.roleConflict()) {
      return;
    }

    const v = this.createForm.getRawValue();
    const phone = v.phone.trim();
    const body: CreateUserRequest = {
      username: v.username.trim(),
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      initialPassword: v.initialPassword,
      roles,
      ...(phone ? { phone } : {}),
    };

    this.creating.set(true);
    this.createError.set(null);
    this.api.createUser(body).subscribe({
      next: (u) => {
        this.creating.set(false);
        this.closeCreate();
        this.toast.success(`Đã tạo tài khoản ${u.username}`);
        this.loadUsers(0);
      },
      error: (e) => {
        this.creating.set(false);
        this.createError.set(toEnvelope(e));
      },
    });
  }

  private syncUrl(t: AdminTab, page: number): void {
    if (t !== this.tab()) return;
    const kw = t === 'users' ? this.search.trim() || null : null;
    this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        tab: t === 'users' ? null : t,
        page: t === 'users' && page > 0 ? page + 1 : null,
        search: kw,
      },
    });
  }
}
