import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProfileService } from './profile.service';

const BASE = 'http://localhost:3000/profile';

describe('ProfileService', () => {
  let service: ProfileService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProfileService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // The list resource may have requested `GET /profile`; the specs below do not care about it.
    http.match(BASE).forEach((request) => request.flush([]));
    http.verify();
  });

  it('creates an active profile with a single call', async () => {
    const created = service.create({ name: 'Ventas', description: 'Equipo de ventas', active: true });

    const request = http.expectOne((r) => r.method === 'POST' && r.url === BASE);
    expect(request.request.body).toEqual({ name: 'Ventas', description: 'Equipo de ventas' });
    request.flush({ id: 5, name: 'Ventas', description: 'Equipo de ventas', active: true });

    expect((await created).id).toBe(5);
  });

  it('creates an inactive profile by creating it and then updating `active`', async () => {
    const created = service.create({ name: 'Ventas', description: '', active: false });

    http.expectOne((r) => r.method === 'POST' && r.url === BASE).flush({ id: 5, name: 'Ventas', description: '', active: true });
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve));
    const patch = http.expectOne((r) => r.method === 'PATCH' && r.url === `${BASE}/5`);
    expect(patch.request.body).toEqual({ name: 'Ventas', description: '', active: false });
    patch.flush({ id: 5, name: 'Ventas', description: '', active: false });

    expect((await created).active).toBe(false);
  });

  it('reads the ids of the options assigned to a profile', async () => {
    const ids = service.optionIds(3);
    http.expectOne(`${BASE}/3/option-menu`).flush([{ id: 10 }, { id: 20 }]);
    expect(await ids).toEqual([10, 20]);
  });

  it('replaces the profile options with a single PUT of ids', async () => {
    const saved = service.setOptions(3, [10, 20]);

    const request = http.expectOne(`${BASE}/3/option-menu`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ ids: [10, 20] });
    request.flush(null);

    await expect(saved).resolves.toBeNull();
  });
});
