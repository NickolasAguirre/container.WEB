<!-- bmad:context -->
<!-- Verified 2026-11-15 against 2eca67a plus uncommitted changes (tenant code storage). Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## container.WEB

Native Federation host of the frontend (package name `layout-container`): layout, sidebar, login, session, theme and the security screens. Angular 22, Tailwind 4, npm. It mounts the remote `../../what-app/whatsapp-chat-bot-WEB` and calls `../container.API` (`API_URL`, default `http://localhost:3000`). UI text in Spanish, code in English. Context: `CLAUDE_CONTEXT.md`. Notes: `../../Projects/Proyectos/layout-container.md`.

## Policy

- Ask before every `git push`. Write PR descriptions that say what changed and why.

## Where things are

- Remote mount: `public/federation.manifest.json`, registry in `src/app/core/modules/module-registry.ts`, menu from the API in `src/app/layout/nav-links.ts`.
- Adding a remote takes three edits: a manifest entry, an `@source` line in `src/styles.css` (otherwise Tailwind skips its classes), a registry entry (the route is built from it).

## Running and verifying

- Build with `ng build --configuration development`. A plain `ng build` or `ng run layout-container:esbuild:*` overwrites the federation artifacts in `dist/`: `remoteEntry.json` returns 404 and Angular loads twice (NG0203).
- The shell only shows business routes with the remote on 4201 (`ng serve` there; the host runs on 4200). Login needs `container.API` running.

## Conventions that differ from defaults

- Data APIs are ports in `src/app/core/domain/ports/`, bound in `app.config.ts` (`{ provide: AuthApi, useClass: HttpAuthApi }`); implementations live in `src/app/infrastructure/`.
- The tenant is the page's subdomain (`slug`, from `location.hostname`): `TenantService` loads `GET /tenant?slug=` and `AuthService.login` sends it as `tenant`; a token whose `tenantCode` differs from the host's tenant is refused. Never persist a tenant guess.
- Business modules are fixed in code in `src/app/core/modules/module-registry.ts` and mounted only if the session's `modules` claim has them (`canMatch`). Adding a vertical: registry entry, manifest entry, `@source` line in `styles.css`.
- Transitional: `SessionService` mirrors the session's tenant into `localStorage['container.tenantCode']` only because whatsapp-chat-bot-WEB still sends it as `X-Tenant-Id`; remove it when the bot reads the tenant from the token.

## Known pitfalls

- Keep `shareAngularLocales(['es'])` in `federation.config.mjs`; without it the browser cannot resolve `@angular/common/locales/es`.
- Two Angular copies (host and remote) break injection (NG0201/NG0203); the page's importmap must point `@angular/core` to one origin.
- The Shell's `authGuard` doesn't re-run between child routes, so `AuthService.logout` must navigate to `/login` itself.

<!-- /bmad:context -->

## Sucursal (campus) compartida con los remotos

Librería propia `@container/campus` en `src/campus-lib/` (alias en `tsconfig.json` `paths`, versión en su `package.json`, declarada en `sharedMappings` de `federation.config.mjs` como singleton con `strictVersion`). Exporta `CampusContext` (señales `campuses()`, `selected()`, `writable()`, `readOnlyReason()` y `select(id)`), `CampusInfo`, `readOnlyReasonFor` y el stub `provideStandaloneCampus()`. El host la implementa con `CampusService` (`GET /me/campuses`) y la provee en `app.config.ts` con `{ provide: CampusContext, useExisting: CampusService }`; el selector y el aviso de solo lectura viven en el `Shell`.

Cómo la consume un remoto:

- Inyección: `inject(CampusContext, { optional: true })`. Solo lectura: no llamar a `select`. Tolerar `selected() === null` (carga, 0 sucursales, error de red) y `campuses()` vacío. Enviar a la API `selected()` como `campusId`; el selector no es seguridad, cada API autoriza por el claim `campus`.
- Importar siempre `@container/campus` (nunca una ruta relativa dentro del código del remoto) y declarar el alias en el `tsconfig.json` del remoto.
- Su `federation.config.mjs` debe llevar EXACTAMENTE la misma entrada que el host: `sharedMappings: [[['@container/campus'], { singleton: true, strictVersion: true, requiredVersion: { version: 'auto', range: '^' } }]]` (la clave va dentro de un array: con un string suelto Native Federation itera sus letras y no comparte nada). Sin ella el remoto empaqueta su propia copia, el token `CampusContext` no coincide y `inject(..., { optional: true })` devuelve `null` sin avisar (en desarrollo la librería lo señala con un `console.warn`).
- Modo independiente (puerto propio, sin host): proveer `provideStandaloneCampus()` solo en el `app.config.ts` de arranque propio del remoto, nunca en las rutas que expone al host.
- Cambiar el contrato: subir la versión mayor de `src/campus-lib/package.json` y `CAMPUS_CONTRACT_VERSION` a la vez; `strictVersion` impide enlazar host y remotos de generaciones distintas.
