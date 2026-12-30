import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ProfileInput } from '../../../core/domain/models/security.models';
import { serverMessage } from '../../../core/http/http-error';
import { OptionMenuAdminService } from '../../../core/services/optionMenu/option-menu-admin.service';
import { OptionMenuService } from '../../../core/services/optionMenu/option-menu.service';
import { ProfileService } from '../../../core/services/profile/profile.service';
import { PageHeader } from '../../../shared/page-header';
import { OptionTreePicker } from '../shared/option-tree-picker';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, ERROR_TEXT, FIELD } from '../shared/ui';

const EMPTY: ProfileInput = { name: '', description: '', active: true };

@Component({
  selector: 'app-profile-detail-page',
  imports: [PageHeader, RouterLink, FormField, OptionTreePicker],
  host: { class: 'page-default block' },
  template: `
    <app-page-header [title]="isNew() ? 'Nuevo perfil' : 'Editar perfil'" />
    <a routerLink="/seguridad/perfiles" class="mb-6 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
      ← Volver a perfiles
    </a>

    @if (profile.error()) {
      <p role="alert" class="rounded-lg bg-danger-soft p-4 text-danger">No se encontró el perfil.</p>
    } @else if (profile.isLoading()) {
      <p role="status" class="text-muted">Cargando perfil…</p>
    } @else {
      <form class="flex max-w-xl flex-col gap-5 rounded-xl bg-surface p-6 shadow-panel" (submit)="onSubmit($event)" novalidate>
        <div class="flex flex-col gap-2">
          <label for="name" class="font-medium">Nombre</label>
          <input
            id="name"
            type="text"
            [class]="field"
            [formField]="profileForm.name"
            [attr.aria-invalid]="nameError() ? 'true' : null"
            aria-describedby="name-error"
          />
          <p id="name-error" [class]="errorText" role="alert">{{ nameError() }}</p>
        </div>

        <div class="flex flex-col gap-2">
          <label for="description" class="font-medium">Descripción</label>
          <input id="description" type="text" [class]="field" [formField]="profileForm.description" />
        </div>

        <label class="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" class="size-5 accent-primary" [formField]="profileForm.active" />
          <span>Perfil activo</span>
        </label>

        @if (failure()) {
          <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
        }
        @if (notice()) {
          <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">{{ notice() }}</p>
        }

        <button type="submit" [class]="primary" [disabled]="saving()">{{ saving() ? 'Guardando' : 'Guardar perfil' }}</button>
      </form>

      <section class="mt-8 flex max-w-xl flex-col gap-4 rounded-xl bg-surface p-6 shadow-panel" aria-labelledby="options-title">
        <h2 id="options-title" class="text-lg font-semibold">Opciones de menú del perfil</h2>
        @if (isNew()) {
          <p class="text-muted">Guarda el perfil primero para poder elegir sus opciones.</p>
        } @else if (menuOptions.options.isLoading() || assigned.isLoading()) {
          <p role="status" class="text-muted">Cargando opciones…</p>
        } @else if (menuOptions.options.error() || assigned.error()) {
          <p role="alert" class="rounded-lg bg-danger-soft p-3 text-danger">No se pudieron cargar las opciones.</p>
        } @else {
          <app-option-tree-picker legend="Opciones que recibe este perfil" [options]="menuOptions.options.value()" [(selected)]="selectedOptions" />
          @if (optionsFailure()) {
            <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ optionsFailure() }}</p>
          }
          @if (optionsNotice()) {
            <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">{{ optionsNotice() }}</p>
          }
          <button type="button" [class]="secondary" [disabled]="savingOptions()" (click)="saveOptions()">
            {{ savingOptions() ? 'Guardando' : 'Guardar opciones' }}
          </button>
        }
      </section>
    }
  `,
})
export class ProfileDetailPage {
  private readonly profiles = inject(ProfileService);
  private readonly sidebar = inject(OptionMenuService);
  private readonly router = inject(Router);
  protected readonly menuOptions = inject(OptionMenuAdminService);

  /** Route parameter: `nuevo` or the profile id. */
  readonly id = input<string>();

  private readonly profileId = computed<number | null>(() => {
    const raw = this.id();
    const parsed = Number(raw);
    return raw && raw !== 'nuevo' && Number.isInteger(parsed) ? parsed : null;
  });
  protected readonly isNew = computed(() => this.profileId() === null);

  protected readonly profile = resource({
    params: () => this.profileId() ?? undefined,
    loader: ({ params }) => this.profiles.get(params),
  });
  protected readonly assigned = resource({
    params: () => this.profileId() ?? undefined,
    loader: ({ params }) => this.profiles.optionIds(params),
  });

  protected readonly model = linkedSignal<ProfileInput>(() => {
    const loaded = this.profile.value();
    return loaded ? { name: loaded.name, description: loaded.description, active: loaded.active } : EMPTY;
  });
  protected readonly selectedOptions = linkedSignal<readonly number[]>(() => this.assigned.value() ?? []);

  protected readonly profileForm = form(this.model, (path) => {
    required(path.name);
  });

  protected readonly saving = signal(false);
  protected readonly failure = signal('');
  protected readonly notice = signal('');
  protected readonly savingOptions = signal(false);
  protected readonly optionsFailure = signal('');
  protected readonly optionsNotice = signal('');

  protected readonly field = FIELD;
  protected readonly errorText = ERROR_TEXT;
  protected readonly primary = BUTTON_PRIMARY;
  protected readonly secondary = BUTTON_SECONDARY;

  protected readonly nameError = computed(() => {
    const field = this.profileForm.name();
    return field.touched() && field.invalid() ? 'Escribe el nombre del perfil.' : '';
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.failure.set('');
    this.notice.set('');
    void submit(this.profileForm, async () => {
      this.saving.set(true);
      try {
        const id = this.profileId();
        if (id === null) {
          const created = await this.profiles.create(this.model());
          await this.router.navigate(['/seguridad/perfiles', created.id]);
        } else {
          await this.profiles.update(id, this.model());
          this.profile.reload();
          this.notice.set('Cambios guardados.');
        }
      } catch (error) {
        this.failure.set(serverMessage(error) || 'No pudimos guardar el perfil.');
      } finally {
        this.saving.set(false);
      }
      return undefined;
    });
  }

  protected async saveOptions(): Promise<void> {
    const id = this.profileId();
    if (id === null) return;
    this.savingOptions.set(true);
    this.optionsFailure.set('');
    this.optionsNotice.set('');
    try {
      await this.profiles.setOptions(id, this.selectedOptions());
      // The signed-in user may have this profile: refresh the sidebar so the change shows at once.
      this.sidebar.menu.reload();
      this.optionsNotice.set('Opciones guardadas.');
    } catch (error) {
      this.optionsFailure.set(serverMessage(error) || 'No pudimos guardar las opciones.');
    } finally {
      this.savingOptions.set(false);
    }
  }
}
