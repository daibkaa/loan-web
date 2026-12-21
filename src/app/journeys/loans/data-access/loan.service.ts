import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Params } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { LoanDetail, LoanPage, LoanStatus, LoanSummary, SubmitLoanRequest } from './loan.models';

/** Goi loan-service /client-api/v1/loans (token gan boi OAuth resource server interceptor). */
@Injectable({ providedIn: 'root' })
export class LoanService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.clientApiRoot}/loans`;

  /** Query (trang, bo loc) cua danh sach lan cuoi -> nut "quay lai" o man chi tiet giu nguyen vi tri. */
  readonly lastListQuery = signal<Params>({});

  list(page = 0, size = 10, status?: LoanStatus) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    return this.http.get<LoanPage>(this.base, { params });
  }

  get(loanId: string) {
    return this.http.get<LoanDetail>(`${this.base}/${loanId}`);
  }

  /** idempotencyKey giu nguyen khi nguoi dung bam lai sau loi mang (BR-10). */
  submit(body: SubmitLoanRequest, idempotencyKey: string) {
    return this.http.post<LoanSummary>(this.base, body, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  cancel(loanId: string) {
    return this.http.post<LoanDetail>(`${this.base}/${loanId}/cancellation`, null);
  }
}
