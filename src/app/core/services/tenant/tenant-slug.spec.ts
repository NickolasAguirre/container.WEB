import { slugFromHostname } from './tenant-slug';

describe('slugFromHostname', () => {
  it.each([
    ['sonrisa.midominio.com', 'sonrisa'],
    ['Sonrisa.MiDominio.com', 'sonrisa'],
    ['bella-salon.app.midominio.pe', 'bella-salon'],
    ['sonrisa.localhost', 'sonrisa'],
  ])('takes the subdomain of %s', (host, slug) => {
    expect(slugFromHostname(host)).toBe(slug);
  });

  it.each(['localhost', '127.0.0.1', '[::1]', '::1', 'midominio.com', 'www.midominio.com', 'api.midominio.com', '', '-malo.midominio.com'])(
    'has no tenant on %s',
    (host) => {
      expect(slugFromHostname(host)).toBeNull();
    },
  );
});
