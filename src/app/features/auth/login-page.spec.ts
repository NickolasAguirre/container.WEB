import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SessionService } from '../../core/services/auth/session.service';
import { AuthApi, InvalidCredentialsError } from '../../core/domain/ports/auth-api.port';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  const session = { token: 't', user: { id: '1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] };

  function setup(login = vi.fn(() => of(session))) {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: { login, logout: vi.fn(), requestPasswordReset: vi.fn() } }],
    });
    const fixture = TestBed.createComponent(LoginPage);
    const element = fixture.nativeElement as HTMLElement;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    const type = (selector: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, element, login, navigate, type, submit, session: TestBed.inject(SessionService) };
  }

  it('asks for the missing fields without calling the server', async () => {
    const { fixture, element, login, submit } = setup();
    await fixture.whenStable();
    await submit();

    expect(element.textContent).toContain('Escribe tu correo.');
    expect(element.textContent).toContain('Escribe tu contraseña.');
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    const { fixture, element, type, submit } = setup();
    await fixture.whenStable();
    type('#email', 'no-es-un-correo');
    type('#password', 'secreto');
    await submit();

    expect(element.textContent).toContain('Escribe un correo válido.');
  });

  it('shows one generic message for wrong credentials and stays signed out', async () => {
    const { fixture, element, type, submit, session: current } = setup(vi.fn(() => throwError(() => new InvalidCredentialsError())));
    await fixture.whenStable();
    type('#email', 'ana@example.com');
    type('#password', 'incorrecta');
    await submit();

    expect(element.textContent).toContain('El correo o la contraseña no son correctos.');
    expect(current.isAuthenticated()).toBe(false);
  });

  it('starts the session and goes to the page the user wanted', async () => {
    const { fixture, element, login, navigate, type, submit, session: current } = setup();
    fixture.componentRef.setInput('returnUrl', '/numbers');
    await fixture.whenStable();
    type('#email', 'ana@example.com');
    type('#password', 'secreto');
    await submit();

    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secreto' });
    expect(current.isAuthenticated()).toBe(true);
    expect(localStorage.getItem('session')).not.toBeNull();
    expect(navigate).toHaveBeenCalledWith('/numbers');
    expect(element.querySelector('[role=alert]')?.textContent?.trim()).toBeFalsy();
  });

  it('shows the expired-session notice', async () => {
    const { fixture, element } = setup();
    fixture.componentRef.setInput('reason', 'expired');
    await fixture.whenStable();

    expect(element.textContent).toContain('Tu sesión expiró');
  });

  it('toggles password visibility', async () => {
    const { fixture, element } = setup();
    await fixture.whenStable();
    const password = element.querySelector<HTMLInputElement>('#password')!;
    expect(password.type).toBe('password');

    element.querySelector<HTMLButtonElement>('button[aria-label="Mostrar contraseña"]')!.click();
    await fixture.whenStable();
    expect(password.type).toBe('text');
  });
});
