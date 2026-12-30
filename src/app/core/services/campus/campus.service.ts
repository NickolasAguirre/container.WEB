import { HttpClient } from '@angular/common/http';
import { Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { CampusContext, CampusInfo, CampusStatus, readOnlyReasonFor } from '@container/campus';
import { firstValueFrom, timeout } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { SessionService } from '../auth/session.service';

const LOAD_TIMEOUT_MS = 8000;
const STATUSES: readonly CampusStatus[] = ['active', 'readonly', 'deactivated'];

function isCampus(value: unknown): value is CampusInfo {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<CampusInfo>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id !== '' &&
    typeof candidate.name === 'string' &&
    STATUSES.includes(candidate.status as CampusStatus)
  );
}

/**
 * Sucursales del usuario y la que tiene elegida (implementa `CampusContext`, lo que ven los remotos). Carga
 * `GET /me/campuses` al iniciar sesión, recuerda la elección por tenant y usuario y nunca lanza: sin sucursales, con
 * `selected() === null` o con un error de red, el shell sigue funcionando.
 */
@Service()
export class CampusService extends CampusContext {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly session = inject(SessionService);

  private readonly list = signal<readonly CampusInfo[]>([]);
  private readonly selectedId = signal<string | null>(null);
  private readonly loadState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  private requestId = 0;

  /** Clave de localStorage de la elección: depende del tenant y del usuario; `null` sin sesión. */
  private readonly storageKey = computed(() => {
    const tenant = this.session.tenantCode();
    const user = this.session.user();
    return tenant && user ? `container.campus.${tenant}.${user.id}` : null;
  });

  override readonly campuses = this.list.asReadonly();
  override readonly selected = this.selectedId.asReadonly();
  /** La sucursal elegida completa (nombre y estado), o `null`. */
  readonly selectedCampus = computed(() => this.list().find((campus) => campus.id === this.selectedId()) ?? null);
  /** Sin sucursal elegida no se bloquea nada: la API autoriza cada petición por su cuenta. */
  override readonly writable = computed(() => this.readOnlyReason() === null);
  override readonly readOnlyReason = computed(() => readOnlyReasonFor(this.selectedCampus()));
  /** Estado de la carga, por si una pantalla quiere explicar el vacío. */
  readonly status = this.loadState.asReadonly();
  /** El selector solo se muestra con 2 o más sucursales. */
  readonly canChoose = computed(() => this.list().length > 1);

  constructor() {
    super();
    effect(() => {
      const key = this.storageKey();
      untracked(() => {
        // Otro usuario o tenant: no se hereda la elección en memoria del anterior.
        this.selectedId.set(null);
        if (key) void this.load(key);
        else this.reset();
      });
    });
  }

  override select(id: string): void {
    const key = this.storageKey();
    if (!this.list().some((campus) => campus.id === id)) return;
    this.selectedId.set(id);
    if (key) this.writeStored(key, id);
  }

  /** Vuelve a pedir las sucursales (p. ej. tras un error de red). No hace nada sin sesión. */
  reload(): Promise<void> {
    const key = this.storageKey();
    return key ? this.load(key) : Promise.resolve();
  }

  private reset(): void {
    this.requestId++;
    this.list.set([]);
    this.selectedId.set(null);
    this.loadState.set('idle');
  }

  private async load(key: string): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    try {
      const body = await firstValueFrom(this.http.get<unknown>(`${this.apiUrl}/me/campuses`).pipe(timeout(LOAD_TIMEOUT_MS)));
      if (request !== this.requestId) return; // la sesión cambió mientras tanto
      const campuses = Array.isArray(body) ? body.filter(isCampus) : [];
      this.list.set(campuses);
      this.selectedId.set(this.resolveSelection(campuses, key));
      this.loadState.set('ready');
    } catch {
      if (request !== this.requestId) return;
      this.list.set([]);
      this.selectedId.set(null);
      this.loadState.set('error');
    }
  }

  /** La elección actual si sigue visible, si no la guardada, si no la primera activa (o la primera, para consultar). */
  private resolveSelection(campuses: readonly CampusInfo[], key: string): string | null {
    const visible = (id: string | null) => (id !== null && campuses.some((campus) => campus.id === id) ? id : null);
    return (
      visible(this.selectedId()) ??
      visible(this.readStored(key)) ??
      (campuses.find((campus) => campus.status === 'active') ?? campuses[0])?.id ??
      null
    );
  }

  private readStored(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStored(key: string, id: string): void {
    try {
      localStorage.setItem(key, id);
    } catch {
      // sin almacenamiento la elección vive solo en memoria
    }
  }
}
