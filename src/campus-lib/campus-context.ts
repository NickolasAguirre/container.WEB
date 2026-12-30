import { Signal } from '@angular/core';
import { CAMPUS_CONTRACT_VERSION, CampusInfo } from './campus.models';

/**
 * Sucursal activa del usuario. El host (container.WEB) la implementa y la provee; los remotos solo la leen:
 *
 *   private readonly campus = inject(CampusContext, { optional: true });
 *
 * Es un contrato mínimo y de solo lectura para los remotos (no deben llamar a `select`: elegir sucursal es cosa
 * del selector del shell). Todo puede estar vacío: `selected()` es `null` mientras carga, si hay 0 sucursales o si la
 * carga falló; los consumidores deben tolerarlo (la API autoriza cada petición por su cuenta, el selector no es seguridad).
 */
export abstract class CampusContext {
  /** Sucursales visibles para el usuario, ordenadas por nombre. Vacía si no hay o aún no cargó. */
  abstract readonly campuses: Signal<readonly CampusInfo[]>;
  /** `id` de la sucursal elegida, o `null`. */
  abstract readonly selected: Signal<string | null>;
  /** `false` si la sucursal elegida está en solo lectura o desactivada; `true` si se puede escribir o no hay elegida (decide el servidor). */
  abstract readonly writable: Signal<boolean>;
  /** Texto en español de por qué no se puede escribir, o `null`. */
  abstract readonly readOnlyReason: Signal<string | null>;
  /** Elige una sucursal por `id`; se ignora si no está en `campuses()`. Solo la usa el host. */
  abstract select(id: string): void;
}

// Aviso en desarrollo si esta librería se evalúa dos veces en la misma página (host y remoto con copias distintas):
// los tokens de DI no coincidirían y `inject(CampusContext, { optional: true })` devolvería `null` sin error.
const COPY_MARK = Symbol.for('@container/campus:contract');
const registry = globalThis as unknown as Record<symbol, number | undefined>;
if (registry[COPY_MARK] !== undefined) {
  console.warn(
    '[@container/campus] La librería se cargó dos veces en la página: el remoto debe declararla como singleton en su federation.config.mjs (sharedMappings) para usar la copia del host.',
  );
} else {
  registry[COPY_MARK] = CAMPUS_CONTRACT_VERSION;
}
