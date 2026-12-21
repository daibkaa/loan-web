import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Decision, DecisionRequest, QueueItemPage, ScoreBand } from './approval.models';

/** Goi approval-service /client-api/v1/approvals (qua dev proxy, token gan boi OAuth interceptor). */
@Injectable({ providedIn: 'root' })
export class ApprovalService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.clientApiRoot}/approvals`;

  queue(page = 0, size = 20, band?: ScoreBand) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (band) params = params.set('band', band);
    return this.http.get<QueueItemPage>(`${this.base}/queue`, { params });
  }

  /** idempotencyKey giu nguyen khi bam lai sau loi mang. */
  decide(loanId: string, body: DecisionRequest, idempotencyKey: string) {
    return this.http.post<Decision>(`${this.base}/${loanId}/decision`, body, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }
}
