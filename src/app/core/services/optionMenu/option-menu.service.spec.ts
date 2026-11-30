import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MenuNode } from '../../domain/models/menu.models';
import { SessionService } from '../auth/session.service';
import { OptionMenuService } from './option-menu.service';

const TREE: MenuNode[] = [
  {
    id: 2,
    title: 'Seguridad',
    description: '',
    routeUrl: '',
    icon: 'check',
    level: 1,
    positionNumber: 1,
    parentId: null,
    children: [
      { id: 3, title: 'Usuarios', description: '', routeUrl: '/seguridad/usuarios', icon: 'table', level: 2, positionNumber: 1, parentId: 2, children: [] },
    ],
  },
];

describe('OptionMenuService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('does not call the API while there is no session', () => {
    const service = TestBed.inject(OptionMenuService);
    TestBed.tick();

    expect(service.menu.value()).toEqual([]);
    http.expectNone(() => true);
  });

  it("loads the signed-in user's menu tree", async () => {
    TestBed.inject(SessionService).start({ token: 't', user: { id: 'u-1', name: 'Ada', email: 'ada@x.com' }, tenantCode: 'default', modules: ['bot'] }, false);
    const service = TestBed.inject(OptionMenuService);
    TestBed.tick();

    http.expectOne('http://localhost:3000/user/u-1/menu').flush(TREE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(service.menu.value()).toEqual(TREE);
  });
});
