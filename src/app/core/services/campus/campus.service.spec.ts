import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CampusContext } from '@container/campus';
import { appConfig } from '../../../app.config';
import { SessionService } from '../auth/session.service';
import { CampusService } from './campus.service';

const URL = 'http://localhost:3000/me/campuses';
const KEY = 'container.campus.acme.u1';

const ACTIVE_A = { id: 'sede-a', name: 'Centro', status: 'active' };
const ACTIVE_B = { id: 'sede-b', name: 'Norte', status: 'active' };
const READONLY = { id: 'sede-r', name: 'Antigua', status: 'readonly' };
const DEACTIVATED = { id: 'sede-d', name: 'Cerrada', status: 'deactivated' };

describe('CampusService', () => {
  let http: HttpTestingController;
  let session: SessionService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function signIn(userId = 'u1', tenantCode = 'acme'): void {
    session.start({ token: 't', user: { id: userId, name: 'Ana', email: 'ana@example.com' }, tenantCode, modules: [] }, false);
  }

  /** Inicia sesión, deja que el efecto pida las sucursales y responde con `body` (o con el error de `HttpTestingController`). */
  async function load(body: object | null, options: { status?: number } = {}): Promise<CampusService> {
    const service = TestBed.inject(CampusService);
    TestBed.tick();
    const request = http.expectOne(URL);
    if (options.status) request.flush('error', { status: options.status, statusText: 'Error' });
    else request.flush(body);
    await vi.waitFor(() => expect(service.status()).not.toBe('loading'));
    return service;
  }

  it('does not load anything before signing in', () => {
    const service = TestBed.inject(CampusService);
    TestBed.tick();
    http.expectNone(URL);
    expect(service.campuses()).toEqual([]);
    expect(service.selected()).toBeNull();
    expect(service.writable()).toBe(true);
    expect(service.readOnlyReason()).toBeNull();
  });

  it('loads GET /me/campuses after signing in and selects the first active campus', async () => {
    signIn();
    const service = await load([READONLY, ACTIVE_A, ACTIVE_B]);

    expect(service.campuses().map((c) => c.id)).toEqual(['sede-r', 'sede-a', 'sede-b']);
    expect(service.selected()).toBe('sede-a');
    expect(service.writable()).toBe(true);
    expect(service.readOnlyReason()).toBeNull();
    expect(service.canChoose()).toBe(true);
    expect(service.status()).toBe('ready');
  });

  it('is a CampusContext, and the host config exposes it to the remotes under that token', () => {
    expect(TestBed.inject(CampusService)).toBeInstanceOf(CampusContext);
    const providers = appConfig.providers as { provide?: unknown; useExisting?: unknown }[];
    expect(providers.some((p) => p.provide === CampusContext && p.useExisting === CampusService)).toBe(true);
  });

  it('persists the choice per tenant and user, and restores it on the next load', async () => {
    signIn();
    const service = await load([ACTIVE_A, ACTIVE_B]);
    service.select('sede-b');

    expect(service.selected()).toBe('sede-b');
    expect(localStorage.getItem(KEY)).toBe('sede-b');
    expect(localStorage.getItem('container.campus.acme.u2')).toBeNull();

    const reloaded = service.reload();
    http.expectOne(URL).flush([ACTIVE_A, ACTIVE_B]);
    await reloaded;
    expect(service.selected()).toBe('sede-b');
  });

  it('uses the stored campus when it is still visible', async () => {
    localStorage.setItem(KEY, 'sede-b');
    signIn();
    const service = await load([ACTIVE_A, ACTIVE_B]);
    expect(service.selected()).toBe('sede-b');
  });

  it('falls back to the first active campus when the stored one is no longer visible', async () => {
    localStorage.setItem(KEY, 'sede-que-ya-no-veo');
    signIn();
    const service = await load([READONLY, ACTIVE_B]);
    expect(service.selected()).toBe('sede-b');
  });

  it('ignores select() for an unknown id', async () => {
    signIn();
    const service = await load([ACTIVE_A, ACTIVE_B]);
    service.select('inexistente');
    expect(service.selected()).toBe('sede-a');
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('explains a read-only campus in Spanish and blocks writing', async () => {
    signIn();
    const service = await load([READONLY, ACTIVE_A]);
    service.select('sede-r');

    expect(service.writable()).toBe(false);
    expect(service.readOnlyReason()).toBe('Sucursal Antigua en solo lectura: puedes consultar, no modificar');
    service.select('sede-a');
    expect(service.writable()).toBe(true);
    expect(service.readOnlyReason()).toBeNull();
  });

  it('explains a deactivated campus and still lets the user select it to consult', async () => {
    signIn();
    const service = await load([ACTIVE_A, DEACTIVATED]);
    service.select('sede-d');

    expect(service.selected()).toBe('sede-d');
    expect(service.writable()).toBe(false);
    expect(service.readOnlyReason()).toBe('Sucursal Cerrada desactivada: puedes consultar, no modificar');
  });

  it('selects the first campus (to consult) when none is active', async () => {
    signIn();
    const service = await load([DEACTIVATED, READONLY]);
    expect(service.selected()).toBe('sede-d');
    expect(service.writable()).toBe(false);
  });

  it('tolerates an empty list: selected() is null and nothing is blocked', async () => {
    signIn();
    const service = await load([]);
    expect(service.campuses()).toEqual([]);
    expect(service.selected()).toBeNull();
    expect(service.selectedCampus()).toBeNull();
    expect(service.writable()).toBe(true);
    expect(service.canChoose()).toBe(false);
    expect(service.status()).toBe('ready');
  });

  it('discards malformed entries and a non-array body', async () => {
    signIn();
    const service = await load([ACTIVE_A, { id: 'x' }, null, { id: 'y', name: 'Y', status: 'raro' }, 7]);
    expect(service.campuses().map((c) => c.id)).toEqual(['sede-a']);

    const reloaded = service.reload();
    http.expectOne(URL).flush({ not: 'a list' });
    await reloaded;
    expect(service.campuses()).toEqual([]);
  });

  it('survives a network error without throwing: empty list, status error, and reload recovers', async () => {
    signIn();
    const service = await load(null, { status: 500 });
    expect(service.status()).toBe('error');
    expect(service.campuses()).toEqual([]);
    expect(service.selected()).toBeNull();
    expect(service.writable()).toBe(true);

    const reloaded = service.reload();
    http.expectOne(URL).flush([ACTIVE_A]);
    await reloaded;
    expect(service.status()).toBe('ready');
    expect(service.selected()).toBe('sede-a');
  });

  it('clears everything on sign-out and reloads for the next user without inheriting the choice', async () => {
    signIn();
    const service = await load([ACTIVE_A, ACTIVE_B]);
    service.select('sede-b');

    session.end();
    TestBed.tick();
    expect(service.campuses()).toEqual([]);
    expect(service.selected()).toBeNull();
    expect(service.status()).toBe('idle');

    signIn('u2');
    TestBed.tick();
    http.expectOne(URL).flush([ACTIVE_A, ACTIVE_B]);
    await vi.waitFor(() => expect(service.status()).toBe('ready'));
    expect(service.selected()).toBe('sede-a');
  });

  it('ignores a late response from a previous session', async () => {
    signIn();
    const service = TestBed.inject(CampusService);
    TestBed.tick();
    const stale = http.expectOne(URL);

    session.end();
    TestBed.tick();
    stale.flush([ACTIVE_A]);
    await Promise.resolve();

    expect(service.campuses()).toEqual([]);
    expect(service.status()).toBe('idle');
  });
});
