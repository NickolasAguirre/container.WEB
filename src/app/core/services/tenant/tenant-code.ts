/** Same format container.API, Rag-API and the bot validate for a tenant code. */
const TENANT_CODE = /^[a-z0-9][a-z0-9_-]{0,62}$/;

export function isTenantCode(value: unknown): value is string {
  return typeof value === 'string' && TENANT_CODE.test(value);
}
