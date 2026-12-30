import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthApi } from '../core/domain/ports/auth-api.port';
import { SessionService } from '../core/services/auth/session.service';
import { OptionMenuService } from '../core/services/optionMenu/option-menu.service';
import { Shell } from './shell';

describe('Shell (contrato de ancho de página)', () => {
  it('el <main> toma su margen lateral de --page-gutter y no limita el ancho', async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        // El menú no es el objeto de esta prueba: sin red, para que ninguna petición quede pendiente.
        { provide: OptionMenuService, useValue: { menu: { value: signal([]), isLoading: signal(false), error: signal(undefined), reload: vi.fn() } } },
        { provide: AuthApi, useValue: { login: vi.fn(), logout: vi.fn(() => of(undefined)), requestPasswordReset: vi.fn() } }],
    });
    TestBed.inject(SessionService).start(
      { token: 't', user: { id: '1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] },
      false,
    );
    const fixture = TestBed.createComponent(Shell);
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne('http://localhost:3000/me/campuses').flush([]);
    await fixture.whenStable();

    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    const classes = Array.from(main.classList);
    expect(classes).toContain('px-(--page-gutter)');
    expect(classes.some((cls) => cls.includes('max-w-'))).toBe(false);
    expect(classes.some((cls) => /^(sm:|lg:)?px-(\[|\d)/.test(cls))).toBe(false);
  });
});
