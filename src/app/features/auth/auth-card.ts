import { Component, inject, input } from '@angular/core';
import { TenantService } from '../../core/services/tenant/tenant.service';
import { ThemeSwitch } from '../../layout/theme-switch';
import { BrandMark } from '../../shared/brand-mark';

/** Centered layout shared by the signed-out screens. */
@Component({
  selector: 'app-auth-card',
  imports: [BrandMark, ThemeSwitch],
  template: `
    <div class="flex justify-end p-4 sm:p-6">
      <app-theme-switch />
    </div>

    <main id="main" class="mx-auto flex w-full max-w-md flex-col gap-8 px-4 pb-12 pt-4 sm:pt-10">
      <div class="flex items-center gap-3">
        <app-brand-mark [large]="true" />
        <span class="text-lg font-semibold">{{ tenant.systemName() }}</span>
      </div>

      <section class="flex flex-col gap-6 rounded-xl bg-surface p-6 shadow-panel sm:p-8">
        <header>
          <h1 class="text-2xl font-semibold">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="mt-2 text-muted">{{ subtitle() }}</p>
          }
        </header>
        <ng-content />
      </section>
    </main>
  `,
})
export class AuthCard {
  protected readonly tenant = inject(TenantService);

  readonly title = input.required<string>();
  readonly subtitle = input('');
}
