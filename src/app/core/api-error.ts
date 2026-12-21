import { HttpErrorResponse } from '@angular/common/http';

/** ErrorEnvelope chung cua backend (DESIGN.md muc 8). */
export interface ErrorEnvelope {
  code: string;
  message: string;
  traceId: string;
  timestamp: string;
  fieldErrors?: { field: string; reason: string }[];
  /** HTTP status (0 = mat mang). Gan boi errorInterceptor. */
  status?: number;
  /** true = interceptor da bao loi bang toast, man hinh khong can hien lai. */
  handledGlobally?: boolean;
}

/** Loi da chuan hoa ma errorInterceptor nem ra cho component. */
export class ApiError extends Error {
  constructor(readonly envelope: ErrorEnvelope, readonly http: HttpErrorResponse) {
    super(envelope.message);
    this.name = 'ApiError';
  }
}

const SYSTEM_MESSAGE: Record<number, string> = {
  0: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  401: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  429: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.',
  503: 'Hệ thống đang bận, vui lòng thử lại sau.',
};

/** HttpErrorResponse -> ErrorEnvelope. Giu nguyen envelope cua backend neu co. */
export function normalize(err: HttpErrorResponse, traceId: string): ErrorEnvelope {
  const body = err.error;
  if (body && typeof body === 'object' && typeof body.code === 'string') {
    return { ...body, status: err.status, traceId: body.traceId ?? traceId };
  }
  return {
    code: err.status === 0 ? 'NETWORK_ERROR' : `HTTP_${err.status}`,
    message: SYSTEM_MESSAGE[err.status] ?? (err.status >= 500 ? 'Hệ thống gặp sự cố, vui lòng thử lại sau.' : 'Có lỗi xảy ra, vui lòng thử lại.'),
    traceId: err.headers?.get('X-Trace-Id') ?? traceId,
    timestamp: new Date().toISOString(),
    status: err.status,
  };
}

/** Dung trong component: moi loi -> ErrorEnvelope. */
export function toEnvelope(err: unknown): ErrorEnvelope {
  if (err instanceof ApiError) return err.envelope;
  if (err instanceof HttpErrorResponse) return normalize(err, '-');
  return { code: 'CLIENT_ERROR', message: 'Có lỗi xảy ra, vui lòng thử lại.', traceId: '-', timestamp: new Date().toISOString() };
}
