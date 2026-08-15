export interface AppErrorOptions {
  status?: number;
  code?: string;
  cause?: unknown;
}

/**
 * Error raised deliberately by application logic. The message is safe to show to
 * a client, and anything that is not an AppError is treated as an unexpected
 * failure that must be logged and answered with a generic 500.
 */
export class AppError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.status = options.status ?? 400;
    this.code = options.code;
  }
}

export function codedError(code: string, status: number, cause?: unknown) {
  return new AppError(code, { status, code, cause });
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
