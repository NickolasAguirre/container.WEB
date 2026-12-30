import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth/auth.service';
import { SessionService } from '../core/services/auth/session.service';
import { CampusService } from '../core/services/campus/campus.service';
import { TenantService } from '../core/services/tenant/tenant.service';
import { Avatar } from '../shared/avatar';
import { BrandMark } from '../shared/brand-mark';
import { Icon } from '../shared/icon';
import { BrandPanel } from './brand-panel';
import { CampusSelector } from './campus-selector';
import { NavList } from './nav-list';
import { ThemeSwitch } from './theme-switch';
import { UserMenu } from './user-menu';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, NavList, ThemeSwitch, UserMenu, Avatar, Icon, BrandMark, BrandPanel, CampusSelector],
  host: { '(document:keydown.escape)': 'closeMenu()' },
  template: `
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-40 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-fg"
    >
      Saltar al contenido
    </a>

    <div class="flex min-h-dvh">
      <aside
        class="sticky top-0 hidden h-dvh shrink-0 flex-col gap-8 border-r border-line bg-surface px-3 py-5 md:flex md:w-[4.5rem] lg:w-64 lg:px-4"
      >
        <div class="flex items-center gap-3 px-1 md:justify-center lg:justify-start lg:px-2">
          <app-brand-mark />
          <span class="font-extrabold leading-tight md:sr-only lg:not-sr-only">{{ tenant.systemName() }}</span>
        </div>
        <app-nav-list [rail]="true" />
        <p class="mt-auto hidden rounded-lg bg-sunken p-3 text-sm text-muted lg:block">
          Modo demostración. Los datos que ves son de ejemplo.
        </p>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            class="-ml-2 inline-flex size-11 items-center justify-center rounded-lg transition hover:bg-primary-soft active:scale-[0.96] md:hidden"
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            [attr.aria-expanded]="menuOpen()"
            (click)="menuOpen.set(true)"
          >
            <app-icon name="menu" size="size-6" />
          </button>
          <p class="min-w-0 font-semibold leading-tight max-[359px]:hidden md:hidden">{{ tenant.systemName() }}</p>

          <div class="ml-auto flex shrink-0 items-center gap-3 max-[359px]:gap-1.5">
            <span class="hidden rounded-md bg-sunken px-2.5 py-1 text-xs font-medium text-muted sm:inline lg:hidden">
              Demostración
            </span>
            <app-campus-selector class="max-md:hidden empty:hidden" fieldId="campus-select-header" />
            <app-brand-panel />
            <app-theme-switch />
            <app-user-menu />
          </div>
        </header>

        @if (campus.readOnlyReason(); as reason) {
          <p role="status" class="border-b border-line bg-sunken px-(--page-gutter) py-2 text-sm text-muted">{{ reason }}</p>
        }

        <!-- Sin tope de ancho: cada módulo decide el suyo con page-narrow/default/wide/full (ver styles.css). El margen lateral sale de --page-gutter. -->
        <main id="main" tabindex="-1" class="w-full flex-1 px-(--page-gutter) py-6 sm:py-8 lg:py-10">
          <router-outlet />
        </main>
      </div>
    </div>

    @if (menuOpen()) {
      <div class="fixed inset-0 z-40 md:hidden" animate.enter="drawer-enter" animate.leave="drawer-leave">
        <button type="button" class="absolute inset-0 bg-black/55" aria-label="Cerrar menú" (click)="closeMenu()"></button>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          class="drawer-panel absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 bg-surface p-4 shadow-panel"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 px-1">
              <app-brand-mark />
              <span class="font-semibold">{{ tenant.systemName() }}</span>
            </div>
            <button
              type="button"
              class="inline-flex size-11 items-center justify-center rounded-lg transition hover:bg-primary-soft active:scale-[0.96]"
              aria-label="Cerrar menú"
              (click)="closeMenu()"
            >
              <app-icon name="close" size="size-6" />
            </button>
          </div>
          <app-campus-selector class="-mt-4 empty:hidden" fieldId="campus-select-drawer" />
          <app-nav-list (navigated)="closeMenu()" />
          <div class="mt-auto flex flex-col gap-3">
            <p class="rounded-lg bg-sunken p-3 text-sm text-muted">Modo demostración. Los datos que ves son de ejemplo.</p>
            @if (user(); as current) {
              <div class="flex items-center gap-3 border-t border-line pt-3">
                <app-avatar [name]="current.name" />
                <div class="min-w-0">
                  <p class="truncate font-medium">{{ current.name }}</p>
                  <p class="truncate text-sm text-muted">{{ current.email }}</p>
                </div>
              </div>
              <button
                type="button"
                class="min-h-11 rounded-lg px-3 text-left font-medium transition hover:bg-danger-soft hover:text-danger active:scale-[0.98]"
                (click)="signOut()"
              >
                Cerrar sesión
              </button>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class Shell {
  private readonly auth = inject(AuthService);

  protected readonly tenant = inject(TenantService);
  protected readonly campus = inject(CampusService);
  protected readonly user = inject(SessionService).user;
  protected readonly menuOpen = signal(false);

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected async signOut(): Promise<void> {
    this.closeMenu();
    await this.auth.logout();
  }
}
