import { TestBed } from '@angular/core/testing';
import { AuthSession } from '../../domain/models/auth.models';
import { SessionService } from './session.service';

describe('SessionService', () => {
  const session: AuthSession = { token: 'token-1', user: { id: 'u1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('starts signed out', () => {
    const service = TestBed.inject(SessionService);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.user()).toBeNull();
    expect(service.token()).toBeNull();
  });

  it('keeps a remembered session in localStorage', () => {
    const service = TestBed.inject(SessionService);
    service.start(session, true);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.name).toBe('Ana Ruiz');
    expect(localStorage.getItem('session')).not.toBeNull();
    expect(sessionStorage.getItem('session')).toBeNull();
  });

  it('keeps a non-remembered session only for the tab', () => {
    const service = TestBed.inject(SessionService);
    service.start(session, false);

    expect(sessionStorage.getItem('session')).not.toBeNull();
    expect(localStorage.getItem('session')).toBeNull();
  });

  it('restores a stored session when created', () => {
    localStorage.setItem('session', JSON.stringify(session));
    const service = TestBed.inject(SessionService);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe('token-1');
  });

  it('ignores corrupted or malformed stored values', () => {
    localStorage.setItem('session', '{broken');
    expect(TestBed.inject(SessionService).isAuthenticated()).toBe(false);

    TestBed.resetTestingModule();
    localStorage.setItem('session', JSON.stringify({ token: 1 }));
    expect(TestBed.inject(SessionService).isAuthenticated()).toBe(false);
  });

  it('clears the session from memory and from both storages on end', () => {
    const service = TestBed.inject(SessionService);
    service.start(session, true);
    service.end();

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('session')).toBeNull();
    expect(sessionStorage.getItem('session')).toBeNull();
  });
});
