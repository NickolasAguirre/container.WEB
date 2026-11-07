import { HttpErrorResponse } from '@angular/common/http';

/** HTTP status of a failed request, or `0` when the error is not an HTTP one. */
export function statusOf(error: unknown): number {
  return error instanceof HttpErrorResponse ? error.status : 0;
}

/** The server's own explanation (`message` of Nest's error body), when it sent one. */
export function serverMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return '';
  const message: unknown = (error.error as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : '';
}
