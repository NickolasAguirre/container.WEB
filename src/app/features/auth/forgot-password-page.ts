import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth/auth.service';
import { AuthCard } from './auth-card';

@Component({
  selector: 'app-forgot-password-page',
  imports: [AuthCard, FormField, RouterLink],
  template: `
    <app-auth-card title="Recuperar contraseña" subtitle="Te enviaremos un enlace para crear una nueva.">
      @if (sentTo(); as address) {
        <p class="rounded-lg bg-primary-soft p-4 text-sm font-medium text-primary" role="status">
          Si existe una cuenta con {{ address }}, te enviamos un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.
        </p>
      } @else {
        <form class="flex flex-col gap-5" (submit)="onSubmit($event)" novalidate>
          <div class="flex flex-col gap-2">
            <label for="reset-email" class="font-medium">Correo</label>
            <input
              id="reset-email"
              type="email"
              autocomplete="username"
              inputmode="email"
              class="min-h-11 w-full rounded-lg border border-line bg-canvas px-3"
              [formField]="resetForm.email"
              [attr.aria-invalid]="emailMessage() ? 'true' : null"
              aria-describedby="reset-email-error"
            />
            <p id="reset-email-error" class="min-h-5 text-sm font-medium text-danger" role="alert">{{ emailMessage() }}</p>
          </div>

          @if (failure()) {
            <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
          }

          <button
            type="submit"
            class="min-h-11 rounded-lg bg-primary px-5 font-medium text-primary-fg transition hover:bg-primary-hover active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            [disabled]="submitting()"
          >
            {{ submitting() ? 'Enviando' : 'Enviar enlace' }}
          </button>
        </form>
      }

      <a routerLink="/login" class="inline-flex min-h-11 items-center self-start text-sm font-medium text-primary underline-offset-2 hover:underline">
        Volver a iniciar sesión
      </a>
    </app-auth-card>
  `,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);

  protected readonly submitting = signal(false);
  protected readonly failure = signal('');
  protected readonly sentTo = signal('');

  private readonly model = signal({ email: '' });

  protected readonly resetForm = form(this.model, (path) => {
    required(path.email);
    email(path.email);
  });

  protected readonly emailMessage = computed(() => {
    const field = this.resetForm.email();
    if (!field.touched() || !field.invalid()) return '';
    return this.model().email.trim() === '' ? 'Escribe tu correo.' : 'Escribe un correo válido.';
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.failure.set('');
    void submit(this.resetForm, async () => {
      this.submitting.set(true);
      try {
        const address = this.model().email.trim();
        await firstValueFrom(this.auth.requestPasswordReset(address));
        this.sentTo.set(address);
      } catch {
        this.failure.set('No pudimos enviar el enlace. Inténtalo de nuevo.');
      } finally {
        this.submitting.set(false);
      }
      return undefined;
    });
  }
}
