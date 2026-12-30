import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_TENANT } from '../../domain/models/tenant.models';
import { TenantService } from './tenant.service';

const URL = 'http://localhost:3000/tenant';
const BRAND = {
  code: 'acme',
  companyName: 'Acme S.A.',
  systemName: 'Acme Panel',
  logoUrl: 'https://acme.test/logo.png',
  primaryColor: '#112233',
  secondaryColor: '#445566',
};

describe('TenantService', () => {
  let service: TenantService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TenantService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    document.getElementById('tenant-theme')?.remove();
    localStorage.removeItem('container.tenantCode');
    http.verify();
  });

  const style = () => document.getElementById('tenant-theme')?.textContent ?? '';

  it('starts with the defaults before anything loads', () => {
    expect(service.tenant()).toEqual(DEFAULT_TENANT);
    expect(service.systemName()).toBe(DEFAULT_TENANT.systemName);
  });

  it('loads the brand and paints the primary color', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush(BRAND);
    await loaded;

    expect(service.systemName()).toBe('Acme Panel');
    expect(service.companyName()).toBe('Acme S.A.');
    expect(service.logoUrl()).toBe('https://acme.test/logo.png');
    expect(style()).toContain('--primary: #112233');
  });

  it('keeps the defaults, without failing, when the API cannot be reached', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush('', { status: 500, statusText: 'Server Error' });

    await expect(loaded).resolves.toBeUndefined();
    expect(service.tenant()).toEqual(DEFAULT_TENANT);
    expect(style()).toContain(`--primary: ${DEFAULT_TENANT.primaryColor}`);
  });

  it('replaces a color that is not #RRGGBB and empty names with the defaults', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush({ ...BRAND, companyName: '', systemName: '', primaryColor: 'azul' });
    await loaded;

    expect(service.tenant().primaryColor).toBe(DEFAULT_TENANT.primaryColor);
    expect(service.systemName()).toBe(DEFAULT_TENANT.systemName);
    expect(service.companyName()).toBe(DEFAULT_TENANT.companyName);
  });

  it('drops a logo address that is not http(s) or a local path', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush({ ...BRAND, logoUrl: 'javascript:alert(1)' });
    await loaded;

    expect(service.logoUrl()).toBeNull();
  });

  it('reuses the same style element when loaded again', async () => {
    for (const color of ['#112233', '#334455']) {
      const loaded = service.load();
      http.expectOne(URL).flush({ ...BRAND, primaryColor: color });
      await loaded;
    }
    expect(document.querySelectorAll('#tenant-theme')).toHaveLength(1);
    expect(style()).toContain('--primary: #334455');
  });
  it('exposes the code the API gave and marks the tenant as resolved', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush(BRAND);
    await loaded;

    expect(service.code()).toBe('acme');
    expect(service.isResolved()).toBe(true);
    expect(service.notFound()).toBe(false);
    expect(localStorage.getItem('container.tenantCode')).toBeNull();
  });

  it('asks for the tenant of the subdomain', async () => {
    service.slug.set('acme');
    const loaded = service.load();
    http.expectOne(`${URL}?slug=acme`).flush(BRAND);
    await loaded;
    expect(service.isResolved()).toBe(true);
  });

  it('reports an unknown subdomain (404) and keeps the defaults', async () => {
    service.slug.set('nadie');
    const loaded = service.load();
    http.expectOne(`${URL}?slug=nadie`).flush('', { status: 404, statusText: 'Not Found' });
    await loaded;

    expect(service.notFound()).toBe(true);
    expect(service.isResolved()).toBe(false);
    expect(service.code()).toBe(DEFAULT_TENANT.code);
  });

  it('saves both brand colors with PATCH and repaints', async () => {
    const saved = service.saveBrandColors({ primaryColor: '#aabbcc', secondaryColor: '#ddeeff' });
    const request = http.expectOne(`${URL}/brand`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ primaryColor: '#aabbcc', secondaryColor: '#ddeeff' });
    request.flush({ ...BRAND, primaryColor: '#aabbcc', secondaryColor: '#ddeeff' });
    await saved;

    expect(service.tenant().primaryColor).toBe('#aabbcc');
    expect(service.tenant().secondaryColor).toBe('#ddeeff');
    expect(style()).toContain('#aabbcc');
    expect(style()).toContain('--secondary');
  });

  it('does not send an invalid brand color', async () => {
    await expect(service.saveBrandColors({ primaryColor: 'red', secondaryColor: '#ddeeff' })).rejects.toThrow();
    await expect(service.saveBrandColors({ primaryColor: '#aabbcc', secondaryColor: 'red' })).rejects.toThrow();
  });

  it('previews a color without saving it and restores the saved one', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush(BRAND);
    await loaded;

    service.previewBrandColors({ primaryColor: '#aabbcc', secondaryColor: '#ddeeff' });
    expect(style()).toContain('#aabbcc');
    expect(service.tenant().primaryColor).toBe('#112233');
    service.previewBrandColors(null);
    expect(style()).toContain('#112233');
  });

  it('does not trust a response with an invalid code', async () => {
    const loaded = service.load();
    http.expectOne(URL).flush({ ...BRAND, code: 'ACME' });
    await loaded;

    expect(service.isResolved()).toBe(false);
    expect(service.code()).toBe(DEFAULT_TENANT.code);
  });
});
