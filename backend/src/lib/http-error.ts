export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_SIGNATURE'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'OUT_OF_STOCK'
  | 'SHIPPING_OPTION_INVALID'
  | 'INVALID_STATUS_TRANSITION'
  | 'LAST_ACTIVE_COURIER'
  | 'RATE_LIMITED'
  | 'PAYMENT_GATEWAY_ERROR'
  | 'SHIPPING_AREA_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface ValidationDetail {
  path: string;
  message: string;
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static validation(message = 'Data tidak valid', details?: ValidationDetail[]): HttpError {
    return new HttpError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Silakan login terlebih dahulu'): HttpError {
    return new HttpError(401, 'UNAUTHORIZED', message);
  }

  static notFound(message = 'Data tidak ditemukan'): HttpError {
    return new HttpError(404, 'NOT_FOUND', message);
  }

  static conflict(message: string, details?: unknown): HttpError {
    return new HttpError(409, 'CONFLICT', message, details);
  }
}
