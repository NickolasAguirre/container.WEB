import { Service, computed, signal } from '@angular/core';
import { AuthSession } from '../../domain/models/auth.models';

const STORAGE_KEY = 'session';

function isSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.token === 'string' &&
    typeof candidate.user?.id === 'string' &&
    typeof candidate.user.name === 'string' &&
    typeof candidate.user.email === 'string'
  );
}

/** Holds the signed-in session. `remember` keeps it across browser restarts (localStorage), otherwise only for the tab. */
@Service()
export class SessionService {
  private readonly current = signal<AuthSession | null>(this.restore());

  readonly session = this.current.asReadonly();
  readonly user = computed(() => this.current()?.user ?? null);
  readonly token = computed(() => this.current()?.token ?? null);
  readonly isAuthenticated = computed(() => this.current() !== null);

  start(session: AuthSession, remember: boolean): void {
    this.clearStorage();
    try {
      (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // storage unavailable (private mode): the session still lives in memory for this page
    }
    this.current.set(session);
  }

  end(): void {
    this.clearStorage();
    this.current.set(null);
  }

  private restore(): AuthSession | null {
    for (const storage of [this.safeStorage('local'), this.safeStorage('session')]) {
      try {
        const raw = storage?.getItem(STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (isSession(parsed)) return parsed;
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
