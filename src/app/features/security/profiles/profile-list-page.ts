import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profile } from '../../../core/domain/models/security.models';
import { serverMessage } from '../../../core/http/http-error';
import { ProfileService } from '../../../core/services/profile/profile.service';
import { Icon } from '../../../shared/icon';
import { PageHeader } from '../../../shared/page-header';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../shared/ui';

@Component({
  selector: 'app-profile-list-page',
  imports: [PageHeader, RouterLink, Icon, ConfirmDialog],
  host: { class: 'page-default block' },
  template: `
    <app-page-header title="Perfiles" subtitle="Un perfil agrupa las opciones de menú que ve un usuario." />

    <div class="mb-4 flex justify-end">
      <a routerLink="nuevo" [class]="primary"><app-icon name="plus" /> Nuevo perfil</a>
    </div>

    @if (failure()) {
      <p class="mb-4 rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
    }

    @if (service.profiles.isLoading()) {
      <p role="status" class="text-muted">Cargando perfiles…</p>
    } @else if (service.profiles.error()) {
      <div role="alert" class="flex flex-col items-start gap-3 rounded-lg bg-danger-soft p-4 text-danger">
        <p>No se pudieron cargar los perfiles.</p>
        <button type="button" [class]="secondary" (click)="service.profiles.reload()">Reintentar</button>
      </div>
    } @else if (service.profiles.value().length === 0) {
      <p class="rounded-xl bg-surface p-6 text-muted shadow-panel">Todavía no hay perfiles. Crea el primero.</p>
    } @else {
      <div class="overflow-x-auto rounded-xl bg-surface shadow-panel">
        <table class="w-full text-left max-md:block">
          <caption class="sr-only">Perfiles</caption>
          <thead class="border-b border-line text-sm text-muted max-md:sr-only">
            <tr>
              <th scope="col" class="px-4 py-3 font-medium">Nombre</th>
              <th scope="col" class="px-4 py-3 font-medium">Descripción</th>
              <th scope="col" class="px-4 py-3 font-medium">Estado</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody class="max-md:block">
            @for (profile of service.profiles.value(); track profile.id) {
              <tr class="border-b border-line last:border-0 max-md:flex max-md:flex-col max-md:gap-1 max-md:p-4">
                <th scope="row" class="px-4 py-3 text-left font-medium max-md:px-0 max-md:py-0">{{ profile.name }}</th>
                <td class="px-4 py-3 text-muted max-md:px-0 max-md:py-0">{{ profile.description }}</td>
                <td class="px-4 py-3 max-md:px-0 max-md:py-0">{{ profile.active ? 'Activo' : 'Inactivo' }}</td>
                <td class="px-4 py-3 max-md:px-0 max-md:pt-2 max-md:pb-0">
                  <div class="flex justify-end gap-2 max-md:justify-start">
                    <a [routerLink]="[profile.id]" [class]="secondary" [attr.aria-label]="'Editar ' + profile.name">
                      <app-icon name="pencil" /> Editar
                    </a>
                    <button type="button" [class]="secondary" [attr.aria-label]="'Eliminar ' + profile.name" (click)="toDelete.set(profile)">
                      <app-icon name="trash" /> Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (toDelete(); as profile) {
      <app-confirm-dialog
        title="Eliminar perfil"
        [message]="'¿Eliminar el perfil ' + profile.name + '? Los usuarios dejarán de recibir sus opciones.'"
        [busy]="deleting()"
        (confirmed)="remove(profile)"
        (cancelled)="toDelete.set(null)"
      />
    }
  `,
})
export class ProfileListPage {
  protected readonly service = inject(ProfileService);
  protected readonly toDelete = signal<Profile | null>(null);
  protected readonly deleting = signal(false);
  protected readonly failure = signal('');

  protected readonly primary = BUTTON_PRIMARY;
  protected readonly secondary = BUTTON_SECONDARY;

  protected async remove(profile: Profile): Promise<void> {
    this.deleting.set(true);
    this.failure.set('');
    try {
      await this.service.remove(profile.id);
    } catch (error) {
      this.failure.set(serverMessage(error) || `No pudimos eliminar el perfil ${profile.name}.`);
    } finally {
      this.deleting.set(false);
      this.toDelete.set(null);
    }
  }
}
