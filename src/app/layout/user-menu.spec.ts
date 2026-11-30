import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SessionService } from '../core/services/auth/session.service';
import { AuthApi } from '../core/domain/ports/auth-api.port';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  function setup() {
    localStorage.clear();
    sessionStorage.clear();
    const logout = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: { login: vi.fn(), logout, requestPasswordReset: vi.fn() } }],
    });
    const session = TestBed.inject(SessionService);
    session.start({ token: 't', user: { id: '1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] }, false);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(UserMenu);
    return { fixture, element: fixture.nativeElement as HTMLElement, session, logout, navigate };
  }

  it('opens a menu with the account email and closes with Escape', async () => {
    const { fixture, element } = setup();
    await fixture.whenStable();
    const trigger = element.querySelector<HTMLButtonElement>('button[aria-haspopup=menu]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Cuenta de Ana Ruiz');

    trigger.click();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('[role=menu]')?.textContent).toContain('ana@example.com');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when clicking outside', async () => {
    const { fixture, element } = setup();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button[aria-haspopup=menu]')!.click();
    await fixture.whenStable();

    document.body.click();
    await fixture.whenStable();
    expect(element.querySelector('[role=menu]')).toBeNull();
  });

  it('signs out: ends the session and goes to the login', async () => {
    const { fixture, element, session, logout, navigate } = setup();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button[aria-haspopup=menu]')!.click();
    await fixture.whenStable();

    element.querySelector<HTMLButtonElement>('[role=menuitem]')!.click();
    await fixture.whenStable();

    expect(logout).toHaveBeenCalled();
    expect(session.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
