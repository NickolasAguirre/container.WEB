import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { SessionService } from '../services/auth/session.service';
import { BUSINESS_MODULES } from './module-registry';

/** Lets the route match only when the session's tenant has the module; otherwise the URL falls through to "not found". */
export const moduleEnabled =
  (code: string): CanMatchFn =>
  () =>
    inject(SessionService).modules().includes(code);

/** Sends `/` to the first enabled module's home, or to the security screens when the tenant has none. */
export const homeRedirect: CanActivateFn = () => {
  const enabled = inject(SessionService).modules();
  const first = BUSINESS_MODULES.find((module) => enabled.includes(module.code));
  return inject(Router).parseUrl(first?.home ?? '/seguridad');
};
