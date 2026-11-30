/** Company branding returned by `GET /tenant?slug=`. */
export interface Tenant {
  /** Unique tenant identifier; the session token must carry the same one. */
  code: string;
  companyName: string;
  systemName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

/** What the app shows while the tenant loads, or when it cannot be loaded. */
export const DEFAULT_TENANT: Tenant = {
  code: 'default',
  companyName: 'Mi empresa',
  systemName: 'Container',
  logoUrl: null,
  primaryColor: '#1f6f50',
  secondaryColor: '#53635b',
};
