import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, retry, throwError, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ApiError, normalize } from './api-error';
import { ToastService } from './toast.service';

/** Tat toast toan cuc cho mot request: http.get(url, { context: new HttpContext().set(SILENT_ERROR, true) }). */
export const SILENT_ERROR = new HttpContextToken<boolean>(() => false);

const RETRYABLE = [0, 502, 503, 504];
const MAX_RETRY = 2;

/**
 * Xu ly loi HTTP tap trung cho moi request toi API:
 *  - gan X-Trace-Id (backend dung lai lam traceId -> tra log theo NFR-06);
 *  - GET loi mang/502/503/504 -> thu lai 2 lan (0.5s, 1s). POST KHONG retry o day:
 *    submit da co Idempotency-Key, nguoi dung bam lai se dung lai key cu;
 *  - 401 -> bao het phien + dang nhap lai, quay ve dung trang;
 *  - 403, mat mang, 5xx -> toast (loi he thong);
 *  - 400/404/409/422 -> de man hinh hien canh truong/form (loi nghiep vu);
 *  - luon nem ApiError (ErrorEnvelope da chuan hoa) cho component.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRequest = req.url.startsWith(environment.clientApiRoot);
  if (!isApiRequest) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);
  const traceId = req.headers.get('X-Trace-Id') ?? crypto.randomUUID().replace(/-/g, '');
  const traced = req.clone({ setHeaders: { 'X-Trace-Id': traceId } });

  return next(traced).pipe(
    retry({
      count: req.method === 'GET' ? MAX_RETRY : 0,
      delay: (err, attempt) =>
        err instanceof HttpErrorResponse && RETRYABLE.includes(err.status) ? timer(500 * attempt) : throwError(() => err),
    }),
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      const env = normalize(err, traceId);
      const silent = req.context.get(SILENT_ERROR);

      if (err.status === 401) {
        env.handledGlobally = true;
        toast.error(env.message);
        auth.login(router.url);
      } else if (err.status === 403 && env.code === 'FORBIDDEN') {
        // 403 do sai role; 403 nghiep vu (CUSTOMER_NOT_ELIGIBLE) de man hinh tu hien
        env.handledGlobally = !silent;
        if (!silent) toast.error(env.message, `Mã tra cứu ${env.traceId}`);
      } else if (err.status === 0 || err.status >= 500) {
        env.handledGlobally = !silent;
        if (!silent) toast.error(env.message, `Mã lỗi ${env.code} · Mã tra cứu ${env.traceId}`);
      }

      if (!environment.production) {
        console.warn(`[API] ${req.method} ${req.urlWithParams} -> ${err.status} ${env.code} trace=${env.traceId}`);
      }
      return throwError(() => new ApiError(env, err));
    }),
  );
};
