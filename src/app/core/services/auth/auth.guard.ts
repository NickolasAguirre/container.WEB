import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TenantService } from '../tenant/tenant.service';
import { SessionService } from './session.service';

/**
 * Sends signed-out visitors to the login page, remembering where they were going. A session whose tenant is not
 * the one of this host (stale or copied storage) is ended: the host decides the tenant, never the stored session.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const tenant = inject(TenantService);
  const router = inject(Router);
  if (session.isAuthenticated() && tenant.isResolved() && session.tenantCode() !== tenant.code()) session.end();
  return session.isAuthenticated() || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Keeps signed-in users away from the login screens. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return !session.isAuthenticated() || router.createUrlTree(['/']);
};

/** Accepts only in-app paths so a crafted `returnUrl` can never redirect to another site. */
export function safeReturnUrl(candidate: string | null | undefined): string {
  return candidate && candidate.startsWith('/') && !candidate.startsWith('//') ? candidate : '/';
}
