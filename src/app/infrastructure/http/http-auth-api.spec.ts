import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { InvalidCredentialsError, TenantUnavailableError } from '../../core/domain/ports/auth-api.port';
import { HttpAuthApi } from './http-auth-api';

const LOGIN_URL = 'http://localhost:3000/auth/login';
const CREDENTIALS = { email: 'ada@example.com', password: 'secret' };

function jwtFor(claims: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'RS256' })}.${encode(claims)}.signature`;
}

describe('HttpAuthApi', () => {
  let api: HttpAuthApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HttpAuthApi, provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpAuthApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts the credentials and builds the session from the token claims', async () => {
    const token = jwtFor({ sub: 'u-1', email: 'ada@example.com', tenantCode: 'sonrisa', modules: ['bot', 'dentistas'] });
    const result = firstValueFrom(api.login(CREDENTIALS));

    const request = http.expectOne(LOGIN_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(CREDENTIALS);
    request.flush(token);

    expect(await result).toEqual({
      token,
      user: { id: 'u-1', name: 'ada', email: 'ada@example.com' },
      tenantCode: 'sonrisa',
      modules: ['bot', 'dentistas'],
    });
  });

  it.each([400, 401])('maps a %i answer to InvalidCredentialsError', async (status) => {
    const result = firstValueFrom(api.login(CREDENTIALS));

    http.expectOne(LOGIN_URL).flush('', { status, statusText: 'Rejected' });

    await expect(result).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it('maps a 403 (tenant not operating) to TenantUnavailableError', async () => {
    const result = firstValueFrom(api.login(CREDENTIALS));

    http.expectOne(LOGIN_URL).flush('', { status: 403, statusText: 'Forbidden' });

    await expect(result).rejects.toBeInstanceOf(TenantUnavailableError);
  });

  it('rejects a token without tenant', async () => {
    const result = firstValueFrom(api.login(CREDENTIALS));

    http.expectOne(LOGIN_URL).flush(jwtFor({ sub: 'u-1', email: 'ada@example.com' }));

    await expect(result).rejects.toThrow('no tenant');
  });

  it('keeps other server failures as they are', async () => {
    const result = firstValueFrom(api.login(CREDENTIALS));

    http.expectOne(LOGIN_URL).flush('', { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.not.toBeInstanceOf(InvalidCredentialsError);
  });

  it('rejects a response that is not a JWT', async () => {
    const result = firstValueFrom(api.login(CREDENTIALS));

    http.expectOne(LOGIN_URL).flush('not-a-token');

    await expect(result).rejects.toThrow();
  });
});
