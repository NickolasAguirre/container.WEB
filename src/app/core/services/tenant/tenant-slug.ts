const SLUG = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/** Subdomains that are never a client's (the landing, the API, the operator's panel). */
const NOT_A_TENANT = new Set(['www', 'app', 'api', 'admin']);

/**
 * The client's subdomain from the page's host: `sonrisa.midominio.com` and `sonrisa.localhost` give `sonrisa`.
 * A bare host (`localhost`, an IP, `midominio.com`) has none: the API then answers only if it has a single tenant.
 */
export function slugFromHostname(hostname: string): string | null {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (host === '' || host.includes(':') || /^\d+(\.\d+){3}$/.test(host)) return null; // IPv6 / IPv4

  const labels = host.split('.');
  const minLabels = labels[labels.length - 1] === 'localhost' ? 2 : 3;
  if (labels.length < minLabels) return null;

  const slug = labels[0];
  return SLUG.test(slug) && !NOT_A_TENANT.has(slug) ? slug : null;
}
