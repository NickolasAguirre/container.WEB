import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserSummary } from '../../../core/domain/models/security.models';
import { serverMessage } from '../../../core/http/http-error';
import { SessionService } from '../../../core/services/auth/session.service';
import { UserService } from '../../../core/services/user/user.service';
import { Icon } from '../../../shared/icon';
import { PageHeader } from '../../../shared/page-header';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../shared/ui';

@Component({
  selector: 'app-user-list-page',
  imports: [PageHeader, RouterLink, Icon, ConfirmDialog],
  host: { class: 'page-default block' },
  template: `
    <app-page-header title="Usuarios" subtitle="Quién puede entrar al sistema, con qué perfiles y con qué opciones propias." />

    <div class="mb-4 flex justify-end">
      <a routerLink="nuevo" [class]="primary"><app-icon name="plus" /> Nuevo usuario</a>
    </div>

    @if (failure()) {
      <p class="mb-4 rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
    }

    @if (service.users.isLoading()) {
      <p role="status" class="text-muted">Cargando usuarios…</p>
    } @else if (service.users.error()) {
      <div role="alert" class="flex flex-col items-start gap-3 rounded-lg bg-danger-soft p-4 text-danger">
        <p>No se pudieron cargar los usuarios.</p>
        <button type="button" [class]="secondary" (click)="service.users.reload()">Reintentar</button>
      </div>
    } @else if (service.users.value().length === 0) {
      <p class="rounded-xl bg-surface p-6 text-muted shadow-panel">Todavía no hay usuarios.</p>
    } @else {
      <div class="overflow-x-auto rounded-xl bg-surface shadow-panel">
        <table class="w-full text-left max-md:block">
          <caption class="sr-only">Usuarios</caption>
          <thead class="border-b border-line text-sm text-muted max-md:sr-only">
            <tr>
              <th scope="col" class="px-4 py-3 font-medium">Correo</th>
              <th scope="col" class="px-4 py-3 font-medium">Estado</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody class="max-md:block">
            @for (user of service.users.value(); track user.id) {
              <tr class="border-b border-line last:border-0 max-md:flex max-md:flex-col max-md:gap-1 max-md:p-4">
                <th scope="row" class="px-4 py-3 text-left font-medium max-md:px-0 max-md:py-0 max-md:break-all">
                  {{ user.email }}
                  @if (user.id === currentUserId()) {
                    <span class="ml-2 rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-muted">tú</span>
                  }
                </th>
                <td class="px-4 py-3 max-md:px-0 max-md:py-0">{{ user.active ? 'Activo' : 'Inactivo' }}</td>
                <td class="px-4 py-3 max-md:px-0 max-md:pt-2 max-md:pb-0">
                  <div class="flex justify-end gap-2 max-md:justify-start">
                    <a [routerLink]="[user.id]" [class]="secondary" [attr.aria-label]="'Editar ' + user.email">
                      <app-icon name="pencil" /> Editar
                    </a>
                    @if (user.id !== currentUserId()) {
                      <button type="button" [class]="secondary" [attr.aria-label]="'Eliminar ' + user.email" (click)="toDelete.set(user)">
                        <app-icon name="trash" /> Eliminar
                      </button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (toDelete(); as user) {
      <app-confirm-dialog
        title="Eliminar usuario"
        [message]="'¿Eliminar a ' + user.email + '? Ya no podrá iniciar sesión.'"
        [busy]="deleting()"
        (confirmed)="remove(user)"
        (cancelled)="toDelete.set(null)"
      />
    }
  `,
})
export class UserListPage {
  protected readonly service = inject(UserService);
  private readonly session = inject(SessionService);

  protected readonly currentUserId = computed(() => this.session.user()?.id);
  protected readonly toDelete = signal<UserSummary | null>(null);
  protected readonly deleting = signal(false);
  protected readonly failure = signal('');

  protected readonly primary = BUTTON_PRIMARY;
  protected readonly secondary = BUTTON_SECONDARY;

  protected async remove(user: UserSummary): Promise<void> {
    this.deleting.set(true);
    this.failure.set('');
    try {
      await this.service.remove(user.id);
    } catch (error) {
      this.failure.set(serverMessage(error) || `No pudimos eliminar a ${user.email}.`);
    } finally {
      this.deleting.set(false);
      this.toDelete.set(null);
    }
  }
}
