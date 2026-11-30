import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { SessionService } from './session.service';

describe('authInterceptor', () => {
  function setup() {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    const session = TestBed.inject(SessionService);
    session.start({ token: 'abc123', user: { id: '1', name: 'Ana Ruiz', email: 'ana@example.com' }, tenantCode: 'default', modules: ['bot'] }, false);
    return { session, http: TestBed.inject(HttpClient), controller: TestBed.inject(HttpTestingController), router: TestBed.inject(Router) };
  }

  it('adds the bearer token to every request', () => {
    const { http, controller } = setup();
    http.get('/admin/stats').subscribe();

    const request = controller.expectOne('/admin/stats');
    expect(request.request.headers.get('Authorization')).toBe('Bearer abc123');
    request.flush({});
  });

  it('ends the session and goes to the login when the server answers 401', () => {
    const { session, http, controller, router } = setup();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let failed = false;

    http.get('/admin/stats').subscribe({ error: () => (failed = true) });
    controller.expectOne('/admin/stats').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(session.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'expired' } });
  });

  it('keeps the session on other errors', () => {
    const { session, http, controller } = setup();
    http.get('/admin/stats').subscribe({ error: () => undefined });
    controller.expectOne('/admin/stats').flush({}, { status: 500, statusText: 'Server Error' });

    expect(session.isAuthenticated()).toBe(true);
  });
});
