import { Provider, computed, signal } from '@angular/core';
import { CampusContext } from './campus-context';
import { CampusInfo, readOnlyReasonFor } from './campus.models';

const DEFAULT_CAMPUS: CampusInfo = { id: 'sucursal-demo', name: 'Sucursal principal', status: 'active' };

/**
 * Implementación para el modo independiente de un remoto (sin el host de Container): lista fija, sin red ni
 * selector. El remoto la provee solo en su `app.config.ts` de arranque propio, nunca en las rutas que expone al host.
 */
export class StandaloneCampusContext extends CampusContext {
  private readonly list = signal<readonly CampusInfo[]>([]);
  private readonly selectedId = signal<string | null>(null);

  override readonly campuses = this.list.asReadonly();
  override readonly selected = this.selectedId.asReadonly();
  private readonly current = computed(() => this.list().find((campus) => campus.id === this.selectedId()) ?? null);
  override readonly writable = computed(() => readOnlyReasonFor(this.current()) === null);
  override readonly readOnlyReason = computed(() => readOnlyReasonFor(this.current()));

  constructor(campuses: readonly CampusInfo[] = [DEFAULT_CAMPUS]) {
    super();
    this.list.set(campuses);
    this.selectedId.set((campuses.find((campus) => campus.status === 'active') ?? campuses[0])?.id ?? null);
  }

  override select(id: string): void {
    if (this.list().some((campus) => campus.id === id)) this.selectedId.set(id);
  }
}

/** Provider del modo independiente: `providers: [provideStandaloneCampus()]` (o con tus sucursales de prueba). */
export function provideStandaloneCampus(campuses?: readonly CampusInfo[]): Provider {
  return { provide: CampusContext, useFactory: () => new StandaloneCampusContext(campuses) };
}
