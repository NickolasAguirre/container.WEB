/**
 * Versión del contrato de Sucursal. Debe coincidir con la versión mayor de `package.json` de esta librería: es lo
 * que la federación compara (strictVersion) para no enlazar un remoto con un host de otra generación.
 */
export const CAMPUS_CONTRACT_VERSION = 1;

/** Estado de una sucursal: `readonly` y `deactivated` se pueden consultar pero no modificar. */
export type CampusStatus = 'active' | 'readonly' | 'deactivated';

/** Una sucursal visible para el usuario (`GET /me/campuses` de container.API). */
export interface CampusInfo {
  /** Código estable de la sucursal (p. ej. `sede-test`); es el que viaja a las APIs como `campusId`. */
  readonly id: string;
  /** Nombre legible para mostrar. */
  readonly name: string;
  readonly status: CampusStatus;
}

/**
 * Texto en español de por qué no se puede escribir en la sucursal, o `null` si se puede (o si no hay sucursal).
 * Lo comparten el host, el stub y los remotos para que el mensaje sea uno solo.
 */
export function readOnlyReasonFor(campus: CampusInfo | null): string | null {
  if (campus === null || campus.status === 'active') return null;
  return campus.status === 'readonly'
    ? `Sucursal ${campus.name} en solo lectura: puedes consultar, no modificar`
    : `Sucursal ${campus.name} desactivada: puedes consultar, no modificar`;
}
