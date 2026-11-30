import { TestBed } from '@angular/core/testing';
import { Route, Router, UrlSegment, UrlTree, provideRouter } from '@angular/router';
import { SessionService } from '../services/auth/session.service';
import { homeRedirect, moduleEnabled } from './module.guards';

function signIn(modules: string[]): void {
  TestBed.inject(SessionService).start(
    { token: 't', user: { id: '1', name: 'Ana', email: 'ana@example.com' }, tenantCode: 'sonrisa', modules },
    false,
  );
}

describe('module guards', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  const matches = (code: string) => TestBed.runInInjectionContext(() => moduleEnabled(code)({} as Route, [] as UrlSegment[], {} as never));

  it('matches only modules the tenant has', () => {
    signIn(['bot']);
    expect(matches('bot')).toBe(true);
    expect(matches('dentistas')).toBe(false);
  });

  it('matches nothing without a session', () => {
    expect(matches('bot')).toBe(false);
  });

  it('sends "/" to the first enabled module, or to security when there is none', () => {
    const go = () => TestBed.runInInjectionContext(() => homeRedirect({} as never, {} as never)) as UrlTree;
    signIn(['bot']);
    expect(TestBed.inject(Router).serializeUrl(go())).toBe('/whatsapp/dashboard');
    TestBed.inject(SessionService).end();
    signIn([]);
    expect(TestBed.inject(Router).serializeUrl(go())).toBe('/seguridad');
  });
});
