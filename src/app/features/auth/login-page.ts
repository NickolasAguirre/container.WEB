import { Component, computed, inject, input, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../../core/services/auth/auth.guard';
import { AuthService } from '../../core/services/auth/auth.service';
import { InvalidCredentialsError, TenantMismatchError, TenantUnavailableError } from '../../core/domain/ports/auth-api.port';
import { AuthCard } from './auth-card';

function failureMessage(error: unknown): string {
  if (error instanceof InvalidCredentialsError) return 'El correo o la contraseña no son correctos.';
  if (error instanceof TenantUnavailableError) return 'Esta cuenta no está disponible por ahora. Contacta a tu proveedor.';
  if (error instanceof TenantMismatchError) return 'Tu usuario no pertenece a este sitio.';
  return 'No pudimos iniciar sesión. Inténtalo de nuevo.';
}

@Component({
  selector: 'app-login-page',
  imports: [AuthCard, FormField, RouterLink],
  template: `
    <app-auth-card title="Iniciar sesión" subtitle="Entra al panel de tu bot de WhatsApp.">
      @if (reason() === 'expired') {
        <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">Tu sesión expiró. Inicia sesión de nuevo.</p>
      }

      <form class="flex flex-col gap-5" (submit)="onSubmit($event)" novalidate>
        <div class="flex flex-col gap-2">
          <label for="email" class="font-medium">Correo</label>
          <input
            id="email"
            type="email"
            autocomplete="username"
            inputmode="email"
            class="min-h-11 w-full rounded-lg border border-line bg-canvas px-3"
            [formField]="loginForm.email"
            [attr.aria-invalid]="emailMessage() ? 'true' : null"
            aria-describedby="email-error"
          />
          <p id="email-error" class="min-h-5 text-sm font-medium text-danger" role="alert">{{ emailMessage() }}</p>
        </div>

        <div class="flex flex-col gap-2">
          <div class="flex items-baseline justify-between gap-3">
            <label for="password" class="font-medium">Contraseña</label>
            <a routerLink="/olvide-contrasena" class="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-2 hover:underline">
              ¿Olvidaste tu contraseña?
            </a>
          </div>
          <div class="relative">
            <input
              id="password"
              autocomplete="current-password"
              class="min-h-11 w-full rounded-lg border border-line bg-canvas pl-3 pr-20"
              [type]="showPassword() ? 'text' : 'password'"
              [formField]="loginForm.password"
              [attr.aria-invalid]="passwordMessage() ? 'true' : null"
              aria-describedby="password-error"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-1 my-auto h-9 rounded-md px-3 max-md:h-11 max-md:min-w-11 text-sm font-medium text-muted transition hover:bg-primary-soft hover:text-fg"
              [attr.aria-pressed]="showPassword()"
              aria-label="Mostrar contraseña"
              (click)="showPassword.set(!showPassword())"
            >
              {{ showPassword() ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
          <p id="password-error" class="min-h-5 text-sm font-medium text-danger" role="alert">{{ passwordMessage() }}</p>
        </div>

        <label class="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" class="size-5 accent-primary" [formField]="loginForm.remember" />
          <span>Mantener sesión iniciada</span>
        </label>

        @if (failure()) {
          <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
        }

        <button
          type="submit"
          class="min-h-11 rounded-lg bg-primary px-5 font-medium text-primary-fg transition hover:bg-primary-hover active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
          [disabled]="submitting()"
        >
          {{ submitting() ? 'Entrando' : 'Entrar' }}
        </button>
      </form>
    </app-auth-card>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Bound from the `?returnUrl=` and `?reason=` query parameters. */
  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly failure = signal('');

  private readonly model = signal({ email: '', password: '', remember: true });

  protected readonly loginForm = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    required(path.password);
  });

  protected readonly emailMessage = computed(() => {
    const field = this.loginForm.email();
    if (!field.touched() || !field.invalid()) return '';
    return this.model().email.trim() === '' ? 'Escribe tu correo.' : 'Escribe un correo válido.';
  });

  protected readonly passwordMessage = computed(() => {
    const field = this.loginForm.password();
    return field.touched() && field.invalid() ? 'Escribe tu contraseña.' : '';
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.failure.set('');
    void submit(this.loginForm, async () => {
      this.submitting.set(true);
      try {
        const { email: address, password, remember } = this.model();
        await this.auth.login({ email: address, password }, remember);
        await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      } catch (error) {
        this.failure.set(failureMessage(error));
      } finally {
        this.submitting.set(false);
      }
      return undefined;
    });
  }
}
