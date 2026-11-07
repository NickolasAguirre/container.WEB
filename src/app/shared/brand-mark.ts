import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { TenantService } from '../core/services/tenant/tenant.service';
import { Icon } from './icon';

/** The company logo, or the generic icon on the primary color when there is no logo or it fails to load. */
@Component({
  selector: 'app-brand-mark',
  host: { class: 'inline-flex shrink-0' },
  imports: [Icon, NgTemplateOutlet],
  template: `
    @if (tenant.logoUrl(); as logo) {
      @if (!failed()) {
        <img
          [src]="logo"
          [alt]="'Logo de ' + tenant.companyName()"
          class="w-auto object-contain"
          [class]="large() ? 'h-12 max-w-40' : 'h-10 max-w-32'"
          (error)="failed.set(true)"
        />
      } @else {
        <ng-container *ngTemplateOutlet="fallback" />
      }
    } @else {
      <ng-container *ngTemplateOutlet="fallback" />
    }

    <ng-template #fallback>
      <span
        class="inline-flex items-center justify-center rounded-xl bg-primary text-primary-fg"
        [class]="large() ? 'size-12' : 'size-10'"
      >
        <app-icon name="chat" [size]="large() ? 'size-6' : 'size-5'" />
      </span>
    </ng-template>
  `,
})
export class BrandMark {
  protected readonly tenant = inject(TenantService);
  protected readonly failed = signal(false);

  readonly large = input(false);
}
