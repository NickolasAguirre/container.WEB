import { TestBed } from '@angular/core/testing';
import { CAMPUS_CONTRACT_VERSION, CampusContext, StandaloneCampusContext, provideStandaloneCampus, readOnlyReasonFor } from './index';

describe('@container/campus', () => {
  it('readOnlyReasonFor: null si se puede escribir, texto en español si no', () => {
    expect(readOnlyReasonFor(null)).toBeNull();
    expect(readOnlyReasonFor({ id: 'a', name: 'Centro', status: 'active' })).toBeNull();
    expect(readOnlyReasonFor({ id: 'a', name: 'Centro', status: 'readonly' })).toBe(
      'Sucursal Centro en solo lectura: puedes consultar, no modificar',
    );
    expect(readOnlyReasonFor({ id: 'a', name: 'Centro', status: 'deactivated' })).toBe(
      'Sucursal Centro desactivada: puedes consultar, no modificar',
    );
  });

  it('el contrato está en la versión 1 (subirla junto con la mayor de package.json)', () => {
    expect(CAMPUS_CONTRACT_VERSION).toBe(1);
  });

  it('el stub independiente ofrece una sucursal activa fija y se inyecta como CampusContext', () => {
    TestBed.configureTestingModule({ providers: [provideStandaloneCampus()] });
    const context = TestBed.inject(CampusContext);
    expect(context).toBeInstanceOf(StandaloneCampusContext);
    expect(context.campuses()).toHaveLength(1);
    expect(context.selected()).toBe('sucursal-demo');
    expect(context.writable()).toBe(true);
    expect(context.readOnlyReason()).toBeNull();
  });

  it('el stub acepta sucursales de prueba y respeta solo lectura', () => {
    const context = new StandaloneCampusContext([
      { id: 'r', name: 'Vieja', status: 'readonly' },
      { id: 'a', name: 'Nueva', status: 'active' },
    ]);
    expect(context.selected()).toBe('a');
    context.select('r');
    expect(context.writable()).toBe(false);
    expect(context.readOnlyReason()).toContain('solo lectura');
    context.select('zzz');
    expect(context.selected()).toBe('r');
  });

  it('sin el host, inject(CampusContext, { optional: true }) devuelve null', () => {
    expect(TestBed.inject(CampusContext, null)).toBeNull();
  });
});
