# layout-container (carpeta `container.WEB`)

Ubicación: `PROYECTOS/Container/container.WEB` (desde 2026-10-26; antes `PROYECTOS/layout-container`). Repo git independiente (sin remoto). Su par es `../container.API` (API de seguridad); ver `../CLAUDE_CONTEXT.md`. El nombre interno (`package.json`, proyecto Angular, federación) sigue siendo `layout-container`.

Contenedor (host) del frontend, con Native Federation (Angular 22 + Tailwind 4 + Vitest, npm). Es el **core del
frontend**: layout reutilizable, sidebar, login, sesión, tema y menú de usuario. Monta módulos de negocio remotos; hoy
`whatsapp-chat-bot-WEB` (`../../what-app/whatsapp-chat-bot-WEB`). UI en español, código en inglés. Reglas de código: `CLAUDE.md`.

## Qué es dueño de este proyecto
- `src/app/layout/` shell responsive (drawer en móvil, rail de iconos en tablet, sidebar en desktop), `nav-links.ts`
  (las entradas del menú, hoy fijas), tema claro/oscuro (`ThemeService`), menú de usuario.
- `src/app/core/auth/` sesión (`SessionService`: localStorage si "Mantener sesión", si no sessionStorage), `AuthService`,
  `authGuard`/`guestGuard`, `safeReturnUrl`, `authInterceptor` (Bearer; 401 => cierra sesión y `/login?reason=expired`).
- `src/app/features/auth/` login y recuperación de contraseña; `features/not-found-page`, `features/remote-unavailable-page`.
- `src/app/core/domain/` + `infrastructure/http/`: `AuthApi` y `HttpAuthApi` (login real contra `POST /auth/login` de container.API; `logout` y recuperar contraseña siguen siendo no-op).
- `src/app/app.config.ts`: lo que los remotos necesitan del host: `withComponentInputBinding()`, `withViewTransitions()`,
  `LOCALE_ID` + `registerLocaleData(es)`, `provideHttpClient(withInterceptors([authInterceptor]))`, `AuthApi`.
- `src/styles.css` + `src/index.html`: tokens de diseño, tema, animaciones, fuente Geist y script del tema.
  `@source "../../../what-app/whatsapp-chat-bot-WEB/src"` hace que Tailwind genere también las clases usadas por el remoto.

## Cómo se monta un remoto
Pasos y archivos: ver `AGENTS.md`. Dentro del `Shell` (protegido por `authGuard`) el remoto va en una ruta `path: ''` con
`loadChildren`. Si el remoto no carga, se muestra `RemoteUnavailablePage` dentro del layout (no una pantalla en blanco). Rutas desconocidas => `NotFoundPage`.

## Trampas conocidas (aprendidas depurando)
- Build y `shareAngularLocales`: ver `AGENTS.md`.
- Dos copias de Angular (la del host y la del remoto) rompen la inyección. Debe haber una sola: el `importmap` de la
  página debe apuntar `@angular/core` a un único origen.

## Puertos
Contenedor 4200, remoto `whatsapp-chat-bot-WEB` 4201. Vista independiente del remoto: http://localhost:4201 (sin login ni layout).

## Tenant por subdominio y módulos (multi-tenant, fase 3, sin commitear)
- `tenant-slug.ts`: el `slug` sale de `location.hostname` (`sonrisa.midominio.com`, `sonrisa.localhost`); en `localhost` o una IP no hay slug y la API solo responde si hay un único tenant.
- `TenantService.load()` (antes del primer render) llama `GET /tenant?slug=`: marca (nombre, logo, colores) y `code`; expone `isResolved` y `notFound` (404). Ya no guarda nada en storage.
- `AuthService.login` envía `tenant: slug`. Si el host está resuelto y el `tenantCode` del token no coincide, lanza `TenantMismatchError` y no guarda la sesión. Un 403 de la API da `TenantUnavailableError`. `authGuard` cierra una sesión de otro tenant.
- La sesión guarda `tenantCode` y `modules` (claims del JWT); las sesiones antiguas sin ellos se descartan.
- `core/modules/module-registry.ts` es el registro fijo de módulos (`bot` => remoto `whatsapp-chat-bot-WEB`). `module.guards.ts` tiene `moduleEnabled` (como `canMatch`) y `homeRedirect` (para `/`). El menú lateral ya viene filtrado por módulos desde la API.
- Sucursal (campus), pasos 2-3 del plan de `repair-driven/.../propuesta-campus-en-container.md`: `src/campus-lib/` (`@container/campus`, contrato `CampusContext` + stub) compartida por federación como singleton; `core/services/campus/campus.service.ts` la implementa (`GET /me/campuses`, elección en `localStorage['container.campus.<tenant>.<usuario>']`, primera activa por defecto, `writable`/`readOnlyReason` en español); `layout/campus-selector.ts` (visible solo con 2+ sucursales; cabecera en md+, cajón en móvil) y aviso `role=status` bajo la cabecera en `layout/shell.ts`. Cómo la consume un remoto: ver `AGENTS.md`. Ningún remoto la usa aún (repair-driven.WEB es el paso 4). Pendiente: metadato de ruta `data: { campusScoped: true }` (no implementado).
- Transitorio: `SessionService` copia el tenant de la sesión a `localStorage['container.tenantCode']` porque whatsapp-chat-bot-WEB aún lo manda como `X-Tenant-Id` al bot. Se elimina cuando el bot tome el tenant del token (fase 5).
