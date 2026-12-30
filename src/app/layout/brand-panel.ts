import { Component, ElementRef, inject, signal } from '@angular/core';
import { TenantService } from '../core/services/tenant/tenant.service';
import { isHexColor } from '../core/services/tenant/tenant-theme';
import { Icon } from '../shared/icon';

/** Colores sugeridos; el negocio puede elegir cualquier otro. */
const SWATCHES: readonly { name: string; hex: string }[] = [
  { name: 'Arena', hex: '#c19a6b' },
  { name: 'Verde', hex: '#1f6f50' },
  { name: 'Azul', hex: '#2563eb' },
  { name: 'Turquesa', hex: '#0f766e' },
  { name: 'Rojo', hex: '#dc2626' },
  { name: 'Naranja', hex: '#ea580c' },
  { name: 'Violeta', hex: '#7c5cff' },
  { name: 'Grafito', hex: '#475569' },
];

type BrandColorKind = 'primary' | 'secondary';

/**
 * «Personalizar»: el negocio elige su color principal (botones, gráficos y resaltados) y su color secundario (botones
 * secundarios y bordes). Se ven al instante como vista previa y solo se guardan al confirmar; al cancelar o cerrar vuelven los
 * colores guardados. Los colores de estado (éxito, aviso, error) no cambian con la marca.
 */
@Component({
  selector: 'app-brand-panel',
  imports: [Icon],
  host: {
    class: 'relative',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'close()',
  },
  template: `
    <button
      type="button"
      class="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-bold transition hover:bg-primary-soft active:scale-[0.97]"
      aria-label="Personalizar"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open()"
      (click)="toggle()"
    >
      <app-icon name="palette" size="size-4" />
      <span class="hidden sm:inline md:hidden lg:inline">Personalizar</span>
    </button>

    @if (open()) {
      <section
        role="dialog"
        aria-label="Colores de la marca"
        class="absolute right-0 top-full z-30 mt-2 flex max-h-[calc(100dvh-6rem)] w-80 max-w-[calc(100vw-2rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-panel"
      >
        <div class="flex items-start justify-between gap-3">
          <h2 class="text-base font-extrabold">Colores de la marca</h2>
          <button type="button" class="-mr-1 -mt-1 inline-flex size-11 items-center justify-center rounded-lg transition hover:bg-sunken" aria-label="Cerrar" (click)="close()">
            <app-icon name="close" size="size-4" />
          </button>
        </div>
        <p class="text-sm text-muted">
          Elige el color principal y el secundario de tu negocio. Los colores de estado (éxito, aviso, error) no cambian.
        </p>

        @for (picker of pickers; track picker.kind) {
          <fieldset class="m-0 flex flex-col gap-3 border-0 p-0">
            <legend class="mb-1 text-sm font-extrabold">{{ picker.title }}</legend>
            <p class="m-0 text-sm text-muted">{{ picker.help }}</p>
            <div role="group" [attr.aria-label]="'Colores sugeridos, ' + picker.short" class="flex flex-wrap gap-2.5">
              @for (swatch of swatches; track swatch.hex) {
                <button
                  type="button"
                  class="size-11 rounded-xl border-4 transition active:scale-[0.95]"
                  [style.background-color]="swatch.hex"
                  [style.border-color]="value(picker.kind) === swatch.hex ? 'var(--fg)' : 'transparent'"
                  [style.box-shadow]="'inset 0 0 0 2px var(--surface)'"
                  [attr.aria-label]="swatch.name + ', ' + picker.short"
                  [attr.aria-pressed]="value(picker.kind) === swatch.hex"
                  (click)="choose(picker.kind, swatch.hex)"
                ></button>
              }
            </div>
            <label class="flex items-center gap-3 text-sm font-bold">
              Otro color
              <input
                type="color"
                class="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                [attr.aria-label]="'Otro color, ' + picker.short"
                [value]="value(picker.kind)"
                (input)="choose(picker.kind, $any($event.target).value)"
              />
              <span class="font-semibold text-muted">{{ value(picker.kind) }}</span>
            </label>
          </fieldset>
        }

        @if (error()) {
          <p role="alert" class="text-sm text-danger">{{ error() }}</p>
        }

        <div class="flex justify-end gap-2">
          <button type="button" class="min-h-11 rounded-lg px-4 text-sm font-bold transition hover:bg-sunken" (click)="close()">Cancelar</button>
          <button
            type="button"
            class="min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-fg transition hover:bg-primary-hover disabled:opacity-60"
            [disabled]="saving() || !changed()"
            (click)="save()"
          >
            {{ saving() ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </section>
    }
  `,
})
export class BrandPanel {
  private readonly tenant = inject(TenantService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly swatches = SWATCHES;
  protected readonly pickers: readonly { kind: BrandColorKind; title: string; short: string; help: string }[] = [
    { kind: 'primary', title: 'Color principal', short: 'principal', help: 'Botones principales, gráficos y resaltados.' },
    { kind: 'secondary', title: 'Color secundario', short: 'secundario', help: 'Botones secundarios y bordes.' },
  ];
  protected readonly open = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly primary = signal('#000000');
  protected readonly secondary = signal('#000000');
  private readonly savedPrimary = signal('#000000');
  private readonly savedSecondary = signal('#000000');

  protected value(kind: BrandColorKind): string {
    return kind === 'primary' ? this.primary() : this.secondary();
  }

  /** Hay algo distinto de lo guardado. */
  protected changed(): boolean {
    return this.primary() !== this.savedPrimary() || this.secondary() !== this.savedSecondary();
  }

  protected toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    const { primaryColor, secondaryColor } = this.tenant.tenant();
    this.savedPrimary.set(primaryColor.toLowerCase());
    this.savedSecondary.set(secondaryColor.toLowerCase());
    this.primary.set(this.savedPrimary());
    this.secondary.set(this.savedSecondary());
    this.error.set(null);
    this.open.set(true);
  }

  protected choose(kind: BrandColorKind, color: string): void {
    if (!isHexColor(color)) return;
    (kind === 'primary' ? this.primary : this.secondary).set(color.toLowerCase());
    this.tenant.previewBrandColors({ primaryColor: this.primary(), secondaryColor: this.secondary() });
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.tenant.saveBrandColors({ primaryColor: this.primary(), secondaryColor: this.secondary() });
      this.open.set(false);
    } catch {
      this.error.set('No pudimos guardar los colores. Inténtalo de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected close(): void {
    if (!this.open()) return;
    this.tenant.previewBrandColors(null);
    this.open.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }
}
