import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormField, email, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { MenuNode } from '../../../core/domain/models/menu.models';
import { serverMessage, statusOf } from '../../../core/http/http-error';
import { SessionService } from '../../../core/services/auth/session.service';
import { OptionMenuAdminService } from '../../../core/services/optionMenu/option-menu-admin.service';
import { OptionMenuService } from '../../../core/services/optionMenu/option-menu.service';
import { ProfileService } from '../../../core/services/profile/profile.service';
import { UserService } from '../../../core/services/user/user.service';
import { PageHeader } from '../../../shared/page-header';
import { OptionTreePicker } from '../shared/option-tree-picker';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, ERROR_TEXT, FIELD } from '../shared/ui';

interface UserForm {
  email: string;
  password: string;
  active: boolean;
}

const EMPTY: UserForm = { email: '', password: '', active: true };

@Component({
  selector: 'app-user-detail-page',
  imports: [PageHeader, RouterLink, FormField, OptionTreePicker, NgTemplateOutlet],
  host: { class: 'page-default block' },
  template: `
    <app-page-header [title]="isNew() ? 'Nuevo usuario' : 'Editar usuario'" />
    <a routerLink="/seguridad/usuarios" class="mb-6 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
      ← Volver a usuarios
    </a>

    @if (user.error()) {
      <p role="alert" class="rounded-lg bg-danger-soft p-4 text-danger">No se encontró el usuario.</p>
    } @else if (user.isLoading()) {
      <p role="status" class="text-muted">Cargando usuario…</p>
    } @else {
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="flex flex-col gap-6">
          <form class="flex flex-col gap-5 rounded-xl bg-surface p-6 shadow-panel" (submit)="onSubmit($event)" novalidate>
            <div class="flex flex-col gap-2">
              <label for="email" class="font-medium">Correo</label>
              <input
                id="email"
                type="email"
                autocomplete="off"
                [class]="field"
                [formField]="userForm.email"
                [attr.aria-invalid]="emailError() ? 'true' : null"
                aria-describedby="email-error"
              />
              <p id="email-error" [class]="errorText" role="alert">{{ emailError() }}</p>
            </div>

            <div class="flex flex-col gap-2">
              <label for="password" class="font-medium">{{ isNew() ? 'Contraseña' : 'Nueva contraseña' }}</label>
              <input
                id="password"
                type="password"
                autocomplete="new-password"
                [class]="field"
                [formField]="userForm.password"
                [attr.aria-invalid]="passwordError() ? 'true' : null"
                aria-describedby="password-help password-error"
              />
              <p id="password-help" class="text-sm text-muted">
                {{ isNew() ? 'Con ella entrará por primera vez.' : 'Déjala vacía para conservar la actual.' }}
              </p>
              <p id="password-error" [class]="errorText" role="alert">{{ passwordError() }}</p>
            </div>

            @if (!isNew()) {
              <label class="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" class="size-5 accent-primary" [formField]="userForm.active" />
                <span>Usuario activo</span>
              </label>
            }

            @if (failure()) {
              <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
            }
            @if (notice()) {
              <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">{{ notice() }}</p>
            }

            <button type="submit" [class]="primary" [disabled]="saving()">{{ saving() ? 'Guardando' : 'Guardar usuario' }}</button>
          </form>

          <section class="flex flex-col gap-4 rounded-xl bg-surface p-6 shadow-panel" aria-labelledby="profiles-title">
            <h2 id="profiles-title" class="text-lg font-semibold">Perfiles</h2>
            @if (isNew()) {
              <p class="text-muted">Guarda el usuario primero para asignarle perfiles.</p>
            } @else if (profiles.profiles.isLoading() || assignedProfiles.isLoading()) {
              <p role="status" class="text-muted">Cargando perfiles…</p>
            } @else if (profiles.profiles.error() || assignedProfiles.error()) {
              <p role="alert" class="rounded-lg bg-danger-soft p-3 text-danger">No se pudieron cargar los perfiles.</p>
            } @else {
              <fieldset class="flex flex-col">
                <legend class="mb-1 font-medium">Perfiles del usuario</legend>
                @for (profile of activeProfiles(); track profile.id) {
                  <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-primary-soft">
                    <input
                      type="checkbox"
                      class="size-5 accent-primary"
                      [checked]="selectedProfiles().includes(profile.id)"
                      (change)="toggleProfile(profile.id, $any($event.target).checked)"
                    />
                    <span>{{ profile.name }}</span>
                    <span class="text-sm text-muted">{{ profile.description }}</span>
                  </label>
                } @empty {
                  <p class="text-muted">No hay perfiles activos.</p>
                }
              </fieldset>
              @if (profilesFailure()) {
                <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ profilesFailure() }}</p>
              }
              @if (profilesNotice()) {
                <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">{{ profilesNotice() }}</p>
              }
              <button type="button" [class]="secondary" [disabled]="savingProfiles()" (click)="saveProfiles()">
                {{ savingProfiles() ? 'Guardando' : 'Guardar perfiles' }}
              </button>
            }
          </section>
        </div>

        <div class="flex flex-col gap-6">
          <section class="flex flex-col gap-4 rounded-xl bg-surface p-6 shadow-panel" aria-labelledby="options-title">
            <h2 id="options-title" class="text-lg font-semibold">Opciones adicionales</h2>
            <p class="text-sm text-muted">Opciones solo para este usuario, además de las que recibe por sus perfiles.</p>
            @if (isNew()) {
              <p class="text-muted">Guarda el usuario primero para configurar su menú.</p>
            } @else if (menuOptions.options.isLoading() || assignedOptions.isLoading()) {
              <p role="status" class="text-muted">Cargando opciones…</p>
            } @else if (menuOptions.options.error() || assignedOptions.error()) {
              <p role="alert" class="rounded-lg bg-danger-soft p-3 text-danger">No se pudieron cargar las opciones.</p>
            } @else {
              <app-option-tree-picker legend="Opciones propias del usuario" [options]="menuOptions.options.value()" [(selected)]="selectedOptions" />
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

          @if (!isNew()) {
            <section class="flex flex-col gap-3 rounded-xl bg-surface p-6 shadow-panel" aria-labelledby="final-title">
              <h2 id="final-title" class="text-lg font-semibold">Menú final</h2>
              <p class="text-sm text-muted">Lo que verá este usuario: sus perfiles más sus opciones propias.</p>
              @if (finalMenu.isLoading()) {
                <p role="status" class="text-muted">Calculando menú…</p>
              } @else if (finalMenu.error()) {
                <p role="alert" class="rounded-lg bg-danger-soft p-3 text-danger">No se pudo calcular el menú.</p>
              } @else if ((finalMenu.value() ?? []).length === 0) {
                <p class="text-muted">Este usuario no verá ninguna opción.</p>
              } @else {
                <ng-container [ngTemplateOutlet]="menuLevel" [ngTemplateOutletContext]="{ $implicit: finalMenu.value(), depth: 0 }" />
              }
            </section>
          }
        </div>
      </div>
    }

    <ng-template #menuLevel let-nodes let-depth="depth">
      <ul [class]="depth > 0 ? 'ml-5 border-l border-line pl-3' : ''">
        @for (node of nodes; track node.id) {
          <li class="py-1">
            <span class="font-medium">{{ node.title }}</span>
            @if (node.routeUrl) {
              <span class="ml-2 text-sm text-muted">{{ node.routeUrl }}</span>
            }
            @if (node.children.length > 0) {
              <ng-container [ngTemplateOutlet]="menuLevel" [ngTemplateOutletContext]="{ $implicit: node.children, depth: depth + 1 }" />
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class UserDetailPage {
  private readonly users = inject(UserService);
  private readonly sidebar = inject(OptionMenuService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  protected readonly profiles = inject(ProfileService);
  protected readonly menuOptions = inject(OptionMenuAdminService);

  /** Route parameter: `nuevo` or the user id. */
  readonly id = input<string>();

  private readonly userId = computed<string | null>(() => {
    const raw = this.id();
    return raw && raw !== 'nuevo' ? raw : null;
  });
  protected readonly isNew = computed(() => this.userId() === null);

  protected readonly user = resource({
    params: () => this.userId() ?? undefined,
    loader: ({ params }) => this.users.get(params),
  });
  protected readonly assignedProfiles = resource({
    params: () => this.userId() ?? undefined,
    loader: ({ params }) => this.users.profileIds(params),
  });
  protected readonly assignedOptions = resource({
    params: () => this.userId() ?? undefined,
    loader: ({ params }) => this.users.optionIds(params),
  });
  protected readonly finalMenu = resource<MenuNode[], string | undefined>({
    params: () => this.userId() ?? undefined,
    loader: ({ params }) => this.users.finalMenu(params),
  });

  protected readonly model = linkedSignal<UserForm>(() => {
    const loaded = this.user.value();
    return loaded ? { email: loaded.email, password: '', active: loaded.active } : EMPTY;
  });
  protected readonly selectedProfiles = linkedSignal<readonly number[]>(() => this.assignedProfiles.value() ?? []);
  protected readonly selectedOptions = linkedSignal<readonly number[]>(() => this.assignedOptions.value() ?? []);

  protected readonly userForm = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    required(path.password, { when: () => this.isNew() });
  });

  protected readonly activeProfiles = computed(() => this.profiles.profiles.value().filter((profile) => profile.active));

  protected readonly saving = signal(false);
  protected readonly failure = signal('');
  protected readonly notice = signal('');
  protected readonly savingProfiles = signal(false);
  protected readonly profilesFailure = signal('');
  protected readonly profilesNotice = signal('');
  protected readonly savingOptions = signal(false);
  protected readonly optionsFailure = signal('');
  protected readonly optionsNotice = signal('');

  protected readonly field = FIELD;
  protected readonly errorText = ERROR_TEXT;
  protected readonly primary = BUTTON_PRIMARY;
  protected readonly secondary = BUTTON_SECONDARY;

  protected readonly emailError = computed(() => {
    const field = this.userForm.email();
    if (!field.touched() || !field.invalid()) return '';
    return this.model().email.trim() === '' ? 'Escribe el correo.' : 'Escribe un correo válido.';
  });
  protected readonly passwordError = computed(() => {
    const field = this.userForm.password();
    return field.touched() && field.invalid() ? 'Escribe la contraseña.' : '';
  });

  protected toggleProfile(id: number, checked: boolean): void {
    const next = new Set(this.selectedProfiles());
    if (checked) next.add(id);
    else next.delete(id);
    this.selectedProfiles.set([...next]);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.failure.set('');
    this.notice.set('');
    void submit(this.userForm, async () => {
      this.saving.set(true);
      try {
        const { email: address, password, active } = this.model();
        const id = this.userId();
        if (id === null) {
          const created = await this.users.create({ email: address, password });
          await this.router.navigate(['/seguridad/usuarios', created.id]);
        } else {
          await this.users.update(id, { email: address, password, active });
          this.user.reload();
          this.notice.set('Cambios guardados.');
        }
      } catch (error) {
        this.failure.set(
          statusOf(error) === 409 ? 'Ya existe un usuario con ese correo.' : serverMessage(error) || 'No pudimos guardar el usuario.',
        );
      } finally {
        this.saving.set(false);
      }
      return undefined;
    });
  }

  protected async saveProfiles(): Promise<void> {
    const id = this.userId();
    if (id === null) return;
    this.savingProfiles.set(true);
    this.profilesFailure.set('');
    this.profilesNotice.set('');
    try {
      await this.users.setProfiles(id, this.selectedProfiles());
      this.afterAssignmentChange(id);
      this.profilesNotice.set('Perfiles guardados.');
    } catch (error) {
      this.profilesFailure.set(serverMessage(error) || 'No pudimos guardar los perfiles.');
    } finally {
      this.savingProfiles.set(false);
    }
  }

  protected async saveOptions(): Promise<void> {
    const id = this.userId();
    if (id === null) return;
    this.savingOptions.set(true);
    this.optionsFailure.set('');
    this.optionsNotice.set('');
    try {
      await this.users.setOptions(id, this.selectedOptions());
      this.afterAssignmentChange(id);
      this.optionsNotice.set('Opciones guardadas.');
    } catch (error) {
      this.optionsFailure.set(serverMessage(error) || 'No pudimos guardar las opciones.');
    } finally {
      this.savingOptions.set(false);
    }
  }

  /** Refreshes the read-only final menu, and the sidebar when the edited user is the one signed in. */
  private afterAssignmentChange(userId: string): void {
    this.finalMenu.reload();
    if (this.session.user()?.id === userId) this.sidebar.menu.reload();
  }
}
