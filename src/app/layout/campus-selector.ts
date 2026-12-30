import { Component, inject, input } from '@angular/core';
import { CampusInfo } from '@container/campus';
import { CampusService } from '../core/services/campus/campus.service';

/**
 * Selector de Sucursal del shell: un `<select>` nativo. No se pinta con 0 o 1 sucursal (no hay nada que elegir; el
 * nombre del negocio ya está en la barra). `fieldId` evita ids repetidos entre la cabecera y el cajón móvil.
 */
@Component({
  selector: 'app-campus-selector',
  template: `
    @if (campus.canChoose()) {
      <div class="flex items-center gap-2">
        <label [for]="fieldId()" class="text-sm font-medium text-muted">Sucursal</label>
        <select
          [id]="fieldId()"
          aria-label="Sucursal"
          class="min-h-11 min-w-0 max-w-56 flex-1 rounded-lg border border-line bg-canvas px-2 text-sm text-fg"
          (change)="choose($event)"
        >
          @for (option of campus.campuses(); track option.id) {
            <option [value]="option.id" [selected]="option.id === campus.selected()">{{ labelOf(option) }}</option>
          }
        </select>
      </div>
    }
  `,
})
export class CampusSelector {
  protected readonly campus = inject(CampusService);

  readonly fieldId = input('campus-select');

  protected labelOf(option: CampusInfo): string {
    if (option.status === 'readonly') return `${option.name} (solo lectura)`;
    if (option.status === 'deactivated') return `${option.name} (desactivada)`;
    return option.name;
  }

  protected choose(event: Event): void {
    this.campus.select((event.target as HTMLSelectElement).value);
  }
}
