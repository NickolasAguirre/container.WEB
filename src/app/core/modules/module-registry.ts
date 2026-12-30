import { loadRemoteModule } from '@angular-architects/native-federation';
import { Routes } from '@angular/router';

/** A business system the host can mount. It is only reachable by tenants that have its `code` enabled. */
export interface BusinessModule {
  /** Same code as `TenantModule.moduleCode` in container.API and the `modules` claim of the token. */
  code: string;
  /** Where a user of this module lands (path inside the shell). */
  home: string;
  /** First URL segment of the module's routes (e.g. `taller`). Its "unavailable" page only covers this prefix. */
  prefix: string;
  /** Loads the module's routes. If it cannot be loaded the shell stays usable and explains it. */
  load: () => Promise<Routes>;
}

/**
 * Fallback for a remote that cannot be loaded. It is scoped to the module's own prefix: a catch-all `**` would
 * swallow every URL, so one remote being down would also hide the modules that come after it in the registry.
 */
const unavailable = (prefix: string): Routes => [
  {
    path: prefix,
    children: [
      {
        path: '**',
        title: 'Sección no disponible',
        loadComponent: () => import('../../features/remote-unavailable-page').then((m) => m.RemoteUnavailablePage),
      },
    ],
  },
];

const fromRemote = (remote: string, prefix: string) => () =>
  loadRemoteModule(remote, './Routes')
    .then((module) => module.routes as Routes)
    .catch((error) => {
      console.error(`No se pudo cargar el remoto ${remote}`, error);
      return unavailable(prefix);
    });

/** Declares a module once: its `prefix` is used both as metadata and by the fallback of its remote. */
const businessModule = (module: Omit<BusinessModule, 'load'> & { remote: string }): BusinessModule => ({
  code: module.code,
  home: module.home,
  prefix: module.prefix,
  load: fromRemote(module.remote, module.prefix),
});

/**
 * Every module the host knows, fixed in code (the tenant only chooses which of them it can use).
 * Adding a vertical takes: an entry here, a manifest entry, an `@source` line in `styles.css`.
 */
export const BUSINESS_MODULES: readonly BusinessModule[] = [
  businessModule({ code: 'bot', home: '/whatsapp/dashboard', prefix: 'whatsapp', remote: 'whatsapp-chat-bot-WEB' }),
  businessModule({ code: 'celulares', home: '/taller/inicio', prefix: 'taller', remote: 'repair-driven-WEB' }),
  businessModule({ code: 'cash', home: '/caja/actual', prefix: 'caja', remote: 'cash-WEB' }),
];
