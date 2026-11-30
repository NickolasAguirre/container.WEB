import { Service, computed, signal } from '@angular/core';
import { AuthSession } from '../../domain/models/auth.models';

const STORAGE_KEY = 'session';

/**
 * TRANSITIONAL: whatsapp-chat-bot-WEB still reads this key to send `X-Tenant-Id` to the bot. It now holds the tenant of the
 * verified session (not a guess from the API) and is removed on sign-out. Delete it when the bot takes the tenant from the token.
 */
const LEGACY_TENANT_KEY = 'container.tenantCode';

function isSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.token === 'string' &&
    typeof candidate.user?.id === 'string' &&
    typeof candidate.user.name === 'string' &&
    typeof candidate.user.email === 'string' &&
    // Sessions saved before multi-tenancy have no tenant: they are discarded and the user signs in again.
    typeof candidate.tenantCode === 'string' &&
    Array.isArray(candidate.modules) &&
    candidate.modules.every((code) => typeof code === 'string')
  );
}

/** Holds the signed-in session. `remember` keeps it across browser restarts (localStorage), otherwise only for the tab. */
@Service()
export class SessionService {
  private readonly current = signal<AuthSession | null>(this.restore());

  readonly session = this.current.asReadonly();
  readonly user = computed(() => this.current()?.user ?? null);
  readonly token = computed(() => this.current()?.token ?? null);
  readonly tenantCode = computed(() => this.current()?.tenantCode ?? null);
  /** Modules enabled for the session's tenant (a UI hint; the API enforces them). */
  readonly modules = computed(() => this.current()?.modules ?? []);
  readonly isAuthenticated = computed(() => this.current() !== null);

  start(session: AuthSession, remember: boolean): void {
    this.clearStorage();
    try {
      (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // storage unavailable (private mode): the session still lives in memory for this page
    }
    this.current.set(session);
    this.syncLegacyTenant();
  }

  end(): void {
    this.clearStorage();
    this.current.set(null);
    this.syncLegacyTenant();
  }

  private syncLegacyTenant(): void {
    try {
      const code = this.current()?.tenantCode;
      if (code) localStorage.setItem(LEGACY_TENANT_KEY, code);
      else localStorage.removeItem(LEGACY_TENANT_KEY);
    } catch {
      // storage unavailable (private mode)
    }
  }

  private restore(): AuthSession | null {
    for (const storage of [this.safeStorage('local'), this.safeStorage('session')]) {
      try {
        const raw = storage?.getItem(STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (isSession(parsed)) {
          queueMicrotask(() => this.syncLegacyTenant());
          return parsed;
        }
      } catch {
        // corrupted value: ignore it and fall through to a signed-out state
      }
    }
    return null;
  }

  private safeStorage(kind: 'local' | 'session'): Storage | null {
    try {
      return kind === 'local' ? localStorage : sessionStorage;
    } catch {
      return null;
    }
  }

  private clearStorage(): void {
    for (const storage of [this.safeStorage('local'), this.safeStorage('session')]) {
      try {
        storage?.removeItem(STORAGE_KEY);
      } catch {
        // nothing to clear
      }
    }
  }
}
