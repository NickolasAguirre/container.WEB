import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserService } from './user.service';

const BASE = 'http://localhost:3000/user';
const ID = '0192e7a0-0000-7000-8000-000000000001';

describe('UserService', () => {
  let service: UserService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.match(BASE).forEach((request) => request.flush([]));
    http.verify();
  });

  it('creates a user sending the empty `person` the API still reads', async () => {
    const created = service.create({ email: 'ada@example.com', password: 'secreto' });

    const request = http.expectOne((r) => r.method === 'POST' && r.url === BASE);
    expect(request.request.body).toEqual({ email: 'ada@example.com', password: 'secreto', person: {} });
    request.flush({ id: ID, email: 'ada@example.com', active: true });

    expect((await created).id).toBe(ID);
  });

  it('does not send the password when it is empty, so the current one is kept', async () => {
    const updated = service.update(ID, { email: 'ada@example.com', password: '', active: true });

    const request = http.expectOne((r) => r.method === 'PATCH' && r.url === `${BASE}/${ID}`);
    expect(request.request.body).toEqual({ email: 'ada@example.com', active: true });
    request.flush({ id: ID, email: 'ada@example.com', active: true });
    await updated;
  });

  it('sends the new password when there is one', async () => {
    const updated = service.update(ID, { email: 'ada@example.com', password: 'nueva', active: false });

    const request = http.expectOne((r) => r.method === 'PATCH' && r.url === `${BASE}/${ID}`);
    expect(request.request.body).toEqual({ email: 'ada@example.com', active: false, password: 'nueva' });
    request.flush({ id: ID, email: 'ada@example.com', active: false });
    await updated;
  });

  it('reads the ids of the profiles and of the direct options of a user', async () => {
    const profiles = service.profileIds(ID);
    http.expectOne(`${BASE}/${ID}/profile`).flush([{ id: 1 }, { id: 2 }]);
    expect(await profiles).toEqual([1, 2]);

    const options = service.optionIds(ID);
    http.expectOne(`${BASE}/${ID}/option-menu`).flush([{ id: 7 }]);
    expect(await options).toEqual([7]);
  });

  it('replaces profiles and options with a PUT of ids', async () => {
    const profiles = service.setProfiles(ID, [1, 2]);
    const profileRequest = http.expectOne(`${BASE}/${ID}/profile`);
    expect(profileRequest.request.method).toBe('PUT');
    expect(profileRequest.request.body).toEqual({ ids: [1, 2] });
    profileRequest.flush(null);
    await profiles;

    const options = service.setOptions(ID, []);
    const optionRequest = http.expectOne(`${BASE}/${ID}/option-menu`);
    expect(optionRequest.request.method).toBe('PUT');
    expect(optionRequest.request.body).toEqual({ ids: [] });
    optionRequest.flush(null);
    await options;
  });
});
