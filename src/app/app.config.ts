import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEs from '@angular/common/locales/es';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { ActivatedRouteSnapshot, TitleStrategy, provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { TenantService } from './core/services/tenant/tenant.service';
import { TenantTitleStrategy } from './core/services/tenant/tenant-title.strategy';
import { routes } from './app.routes';
import { authInterceptor } from './core/services/auth/auth.interceptor';
import { CampusContext } from '@container/campus';
import { CampusService } from './core/services/campus/campus.service';
import { AuthApi } from './core/domain/ports/auth-api.port';
import { HttpAuthApi } from './infrastructure/http/http-auth-api';

registerLocaleData(localeEs);

/** Full path of the deepest active route; the snapshots handed to the view-transition hook are the router root. */
function pathOf(root: ActivatedRouteSnapshot): string {
  let leaf = root;
  while (leaf.firstChild) leaf = leaf.firstChild;
  return leaf.pathFromRoot.flatMap((route) => route.url.map((segment) => segment.path)).join('/');
}

/**
 * The route (if any) that groups tabbed sections: a parent route that declares `data: { tabbed: true }`. Moving between two tabs of
 * the same group must not animate the page (the tab bar and header stay put; only the section below changes).
 */
function tabbedGroupOf(root: ActivatedRouteSnapshot): unknown {
  let leaf = root;
  while (leaf.firstChild) leaf = leaf.firstChild;
  return [...leaf.pathFromRoot].reverse().find((route) => route.routeConfig?.data?.['tabbed'] === true)?.routeConfig ?? null;
}

/**
 * The container owns everything the federated modules rely on: the router features (input binding from
 * route params, view transitions), the locale, the HTTP client with the auth interceptor and the session.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'es' },
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({
        skipInitialTransition: true,
        // Query-only changes (switching tabs) are animated by the page itself, not by a full page transition.
        onViewTransitionCreated: ({ transition, from, to }) => {
          // A skipped or aborted transition (same page, hidden tab) rejects `ready`; that is expected, not an error.
          transition.ready.catch(() => undefined);
          if (pathOf(from) === pathOf(to)) transition.skipTransition();
          // Switching between the tabs of one tabbed screen (catalog, settings): only the section changes, no page animation.
          const group = tabbedGroupOf(to);
          if (group !== null && group === tabbedGroupOf(from)) transition.skipTransition();
        },
      }),
    ),
    { provide: AuthApi, useClass: HttpAuthApi },
    // Sucursal activa para los remotos: ellos inyectan `CampusContext` (contrato compartido), el host la implementa.
    { provide: CampusContext, useExisting: CampusService },
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: TitleStrategy, useExisting: TenantTitleStrategy },
    // Branding (name, logo, colors) is public, so it loads before the first screen; a failure keeps the defaults.
    provideAppInitializer(() => inject(TenantService).load()),
  ],
};
