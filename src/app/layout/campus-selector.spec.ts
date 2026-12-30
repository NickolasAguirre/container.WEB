import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthApi } from '../core/domain/ports/auth-api.port';
import { SessionService } from '../core/services/auth/session.service';
import { CampusService } from '../core/services/campus/campus.service';
import { OptionMenuService } from '../core/services/optionMenu/option-menu.service';
import { CampusSelector } from './campus-selector';
import { Shell } from './shell';

const CENTRO = { id: 'sede-a', name: 'Centro', status: 'active' };
const NORTE = { id: 'sede-b', name: 'Norte', status: 'active' };
const ANTIGUA = { id: 'sede-r', name: 'Antigua', status: 'readonly' };
const CERRADA = { id: 'sede-d', name: 'Cerrada', status: 'deactivated' };

describe('Selector de Sucursal', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        // El menú del shell no es el objeto de estas pruebas: sin red, para que nada quede pendiente.
        { provide: OptionMenuService, useValue: { menu: { value: signal([]), isLoading: signal(false), error: signal(undefined), reload: vi.fn() } } },
        { provide: AuthApi, useValue: { login: vi.fn(), logout: vi.fn(() => of(undefined)), requestPasswordReset: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionService).start(
      { token: 't', user: { id: 'u1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'acme', modules: [] },
      false,
    );
  });

  afterEach(() => localStorage.clear());

  async function render<T>(component: new () => T, campuses: object) {
    const fixture = TestBed.createComponent(component);
    TestBed.tick();
    http.expectOne('http://localhost:3000/me/campuses').flush(campuses);
    const service = TestBed.inject(CampusService);
    await vi.waitFor(() => expect(service.status()).toBe('ready'));
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement, service };
  }

  describe('CampusSelector', () => {
    it.each([
      ['0 sucursales', []],
      ['1 sucursal', [CENTRO]],
    ])('no se muestra con %s', async (_name, campuses) => {
      const { element } = await render(CampusSelector, campuses);
      expect(element.querySelector('select')).toBeNull();
      expect(element.textContent?.trim()).toBe('');
    });

    it('no se muestra si la carga falla', async () => {
      const fixture = TestBed.createComponent(CampusSelector);
      TestBed.tick();
      http.expectOne('http://localhost:3000/me/campuses').flush('x', { status: 500, statusText: 'Error' });
      await vi.waitFor(() => expect(TestBed.inject(CampusService).status()).toBe('error'));
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).querySelector('select')).toBeNull();
    });

    it('con 2 o más sucursales muestra un <select> con aria-label y etiqueta visible «Sucursal»', async () => {
      const { element } = await render(CampusSelector, [CENTRO, NORTE]);
      const select = element.querySelector('select')!;
      expect(select.getAttribute('aria-label')).toBe('Sucursal');
      const label = element.querySelector('label')!;
      expect(label.textContent?.trim()).toBe('Sucursal');
      expect(label.getAttribute('for')).toBe(select.id);
      expect(select.classList.contains('min-h-11')).toBe(true);
      expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual(['Centro', 'Norte']);
      expect(select.value).toBe('sede-a');
    });

    it('rotula las sucursales en solo lectura y desactivadas', async () => {
      const { element } = await render(CampusSelector, [CENTRO, ANTIGUA, CERRADA]);
      const labels = Array.from(element.querySelectorAll('option')).map((o) => o.textContent?.trim());
      expect(labels).toEqual(['Centro', 'Antigua (solo lectura)', 'Cerrada (desactivada)']);
    });

    it('al cambiar la selección elige la sucursal y la recuerda', async () => {
      const { element, service } = await render(CampusSelector, [CENTRO, NORTE]);
      const select = element.querySelector('select')!;
      select.value = 'sede-b';
      select.dispatchEvent(new Event('change'));

      expect(service.selected()).toBe('sede-b');
      expect(localStorage.getItem('container.campus.acme.u1')).toBe('sede-b');
    });
  });

  describe('Shell', () => {
    it('muestra el selector en la cabecera y en el cajón móvil solo con 2 o más sucursales', async () => {
      const { fixture, element } = await render(Shell, [CENTRO, NORTE]);
      expect(element.querySelectorAll('header select[aria-label="Sucursal"]')).toHaveLength(1);

      (element.querySelector('button[aria-label="Abrir menú"]') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(element.querySelectorAll('[role=dialog] select[aria-label="Sucursal"]')).toHaveLength(1);
    });

    it('no muestra selector con una sola sucursal', async () => {
      const { element } = await render(Shell, [CENTRO]);
      expect(element.querySelector('select')).toBeNull();
    });

    it('no muestra aviso con una sucursal activa', async () => {
      const { element } = await render(Shell, [CENTRO, NORTE]);
      expect(element.querySelector('[role=status]')).toBeNull();
    });

    it('avisa bajo la cabecera cuando la elegida está en solo lectura y lo quita al cambiar', async () => {
      const { fixture, element, service } = await render(Shell, [CENTRO, ANTIGUA]);
      service.select('sede-r');
      fixture.detectChanges();
      const notice = element.querySelector('[role=status]')!;
      expect(notice.textContent?.trim()).toBe('Sucursal Antigua en solo lectura: puedes consultar, no modificar');
      expect(notice.previousElementSibling?.tagName).toBe('HEADER');

      service.select('sede-a');
      fixture.detectChanges();
      expect(element.querySelector('[role=status]')).toBeNull();
    });

    it('avisa también cuando es la única sucursal y está desactivada', async () => {
      const { element } = await render(Shell, [CERRADA]);
      expect(element.querySelector('select')).toBeNull();
      expect(element.querySelector('[role=status]')?.textContent?.trim()).toBe(
        'Sucursal Cerrada desactivada: puedes consultar, no modificar',
      );
    });
  });
});
