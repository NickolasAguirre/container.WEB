import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

/** Shown inside the shell when the federated business module cannot be loaded. */
@Component({
  selector: 'app-remote-unavailable-page',
  imports: [PageHeader],
  host: { class: 'page-default block' },
  template: `
    <app-page-header
      title="Esta sección no está disponible"
      subtitle="No se pudo cargar el módulo. Revisa tu conexión o que el servicio esté en línea e inténtalo de nuevo."
    />
    <button
      type="button"
      class="min-h-11 rounded-lg bg-primary px-5 font-medium text-primary-fg transition hover:bg-primary-hover active:scale-[0.98]"
      (click)="reload()"
    >
      Reintentar
    </button>
  `,
})
export class RemoteUnavailablePage {
  protected reload(): void {
    location.reload();
  }
}
