export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
  /** The tenant the token was issued for (claim `tenantCode`). */
  tenantCode: string;
  /** Modules enabled for that tenant when the token was issued (claim `modules`); a hint for the UI, the API enforces them. */
  modules: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
  /** Subdomain the page was opened on; the API resolves the tenant from it. */
  tenant?: string;
}
