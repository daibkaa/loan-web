import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import {
  AdminLoan,
  AdminLoanStatus,
  CreateUserRequest,
  DeadLetter,
  GrantRoleRequest,
  Page,
  ReplayResult,
  Role,
  RoleChange,
  SetUserStatusRequest,
  User,
} from './admin.models';

/**
 * Tich hop admin-service theo ba spec client-api: admin-users, admin-loans, admin-dead-letters
 * (/client-api/v1/admin/**, token gan boi OAuth interceptor qua dev proxy).
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.clientApiRoot}/admin`;
  private readonly usersBase = `${this.base}/users`;

  listUsers(page = 0, size = 20, search?: string) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (search) params = params.set('search', search);
    return this.http.get<Page<User>>(this.usersBase, { params });
  }

  createUser(body: CreateUserRequest) {
    return this.http.post<User>(this.usersBase, body);
  }

  setUserStatus(userId: string, enabled: boolean) {
    const body: SetUserStatusRequest = { enabled };
    return this.http.put<User>(`${this.usersBase}/${encodeURIComponent(userId)}/status`, body);
  }

  // ---------- Phan quyen ----------

  grantRole(userId: string, role: Role) {
    const body: GrantRoleRequest = { role };
    return this.http.post<User>(`${this.usersBase}/${encodeURIComponent(userId)}/roles`, body);
  }

  revokeRole(userId: string, role: Role) {
    return this.http.delete<User>(`${this.usersBase}/${encodeURIComponent(userId)}/roles/${role}`);
  }

  listRoleChanges(page = 0, size = 20, userId?: string) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (userId) params = params.set('userId', userId);
    return this.http.get<Page<RoleChange>>(`${this.base}/role-changes`, { params });
  }

  // ---------- Read model ho so ----------

  listLoans(page = 0, size = 20, status?: AdminLoanStatus, customerId?: string) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (customerId) params = params.set('customerId', customerId);
    return this.http.get<Page<AdminLoan>>(`${this.base}/loans`, { params });
  }

  // ---------- Event loi (.DLT) ----------

  listDeadLetters(page = 0, size = 20, replayed?: boolean, loanId?: string) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (replayed !== undefined) params = params.set('replayed', replayed);
    if (loanId) params = params.set('loanId', loanId);
    return this.http.get<Page<DeadLetter>>(`${this.base}/dead-letters`, { params });
  }

  replayDeadLetter(deadLetterId: number) {
    return this.http.post<ReplayResult>(`${this.base}/dead-letters/${deadLetterId}/replay`, null);
  }
}
