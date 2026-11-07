import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthApi } from '../../core/domain/ports/auth-api.port';
import { ForgotPasswordPage } from './forgot-password-page';

describe('ForgotPasswordPage', () => {
  function setup() {
    const requestPasswordReset = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: { login: vi.fn(), logout: vi.fn(), requestPasswordReset } }],
    });
    const fixture = TestBed.createComponent(ForgotPasswordPage);
    return { fixture, element: fixture.nativeElement as HTMLElement, requestPasswordReset };
  }

  it('validates the email before sending', async () => {
    const { fixture, element, requestPasswordReset } = setup();
    await fixture.whenStable();
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(element.textContent).toContain('Escribe tu correo.');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('confirms without revealing whether the account exists', async () => {
    const { fixture, element, requestPasswordReset } = setup();
    await fixture.whenStable();
    const input = element.querySelector<HTMLInputElement>('#reset-email')!;
    input.value = 'nadie@example.com';
    input.dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(requestPasswordReset).toHaveBeenCalledWith('nadie@example.com');
    expect(element.textContent).toContain('Si existe una cuenta con nadie@example.com');
    expect(element.querySelector('form')).toBeNull();
  });
});
