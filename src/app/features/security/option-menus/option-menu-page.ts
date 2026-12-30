import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormField, form, min, required, submit } from '@angular/forms/signals';
import { OptionMenuInput, OptionMenuItem } from '../../../core/domain/models/security.models';
import { serverMessage } from '../../../core/http/http-error';
import { OptionMenuAdminService } from '../../../core/services/optionMenu/option-menu-admin.service';
import { OptionMenuService } from '../../../core/services/optionMenu/option-menu.service';
import { ICON_NAMES, Icon, IconName, isIconName } from '../../../shared/icon';
import { PageHeader } from '../../../shared/page-header';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { OptionTreeNode, buildOptionTree, levelUnder, subtreeIds } from '../shared/option-tree';
import { BUTTON_DANGER, BUTTON_PRIMARY, BUTTON_SECONDARY, ERROR_TEXT, FIELD } from '../shared/ui';

/** Form state: the parent is a string because a `<select>` holds strings; `''` means "first level". */
interface OptionForm {
  title: string;
  description: string;
  routeUrl: string;
  icon: string;
  parentId: string;
  positionNumber: number;
}

const NEW = 'new';
const EMPTY: OptionForm = { title: '', description: '', routeUrl: '', icon: 'file', parentId: '', positionNumber: 1 };

@Component({
  selector: 'app-option-menu-page',
  imports: [PageHeader, FormField, Icon, NgTemplateOutlet, ConfirmDialog],
  host: { class: 'page-default block' },
  template: `
    <app-page-header
      title="Opciones de menú"
      subtitle="El menú que ve cada usuario sale de estas opciones. Una opción sin ruta funciona como grupo."
    />

    @if (service.options.isLoading()) {
      <p role="status" class="text-muted">Cargando opciones…</p>
    } @else if (service.options.error()) {
      <div role="alert" class="flex flex-col items-start gap-3 rounded-lg bg-danger-soft p-4 text-danger">
        <p>No se pudieron cargar las opciones de menú.</p>
        <button type="button" [class]="secondary" (click)="service.options.reload()">Reintentar</button>
      </div>
    } @else {
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section class="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-panel" aria-labelledby="tree-title">
          <div class="flex items-center justify-between gap-3">
            <h2 id="tree-title" class="text-lg font-semibold">Árbol de opciones</h2>
            <button type="button" [class]="primary" (click)="select(newKey)"><app-icon name="plus" /> Nueva</button>
          </div>
          @if (tree().length === 0) {
            <p class="text-muted">Todavía no hay opciones. Crea la primera.</p>
          } @else {
            <nav aria-label="Árbol de opciones">
              <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: tree(), depth: 0 }" />
            </nav>
          }
        </section>

        <section class="rounded-xl bg-surface p-6 shadow-panel" aria-labelledby="form-title">
          <h2 id="form-title" class="mb-4 text-lg font-semibold">{{ isNew() ? 'Nueva opción' : 'Editar opción' }}</h2>
          <form class="flex flex-col gap-5" (submit)="onSubmit($event)" novalidate>
            <div class="flex flex-col gap-2">
              <label for="title" class="font-medium">Título</label>
              <input
                id="title"
                type="text"
                [class]="field"
                [formField]="optionForm.title"
                [attr.aria-invalid]="titleError() ? 'true' : null"
                aria-describedby="title-error"
              />
              <p id="title-error" [class]="errorText" role="alert">{{ titleError() }}</p>
            </div>

            <div class="flex flex-col gap-2">
              <label for="description" class="font-medium">Descripción</label>
              <input id="description" type="text" [class]="field" [formField]="optionForm.description" />
            </div>

            <div class="flex flex-col gap-2">
              <label for="routeUrl" class="font-medium">Ruta</label>
              <input id="routeUrl" type="text" [class]="field" [formField]="optionForm.routeUrl" aria-describedby="route-help" />
              <p id="route-help" class="text-sm text-muted">Por ejemplo /seguridad/usuarios. Déjala vacía si es un grupo.</p>
            </div>

            <div class="grid gap-5 sm:grid-cols-2">
              <div class="flex flex-col gap-2">
                <label for="icon" class="font-medium">Icono</label>
                <div class="flex items-center gap-3">
                  <span class="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-sunken" aria-hidden="true">
                    <app-icon [name]="previewIcon()" />
                  </span>
                  <select id="icon" [class]="field" [formField]="optionForm.icon">
                    @for (name of iconNames; track name) {
                      <option [value]="name">{{ name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="flex flex-col gap-2">
                <label for="position" class="font-medium">Posición</label>
                <input id="position" type="number" [class]="field" [formField]="optionForm.positionNumber" />
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <label for="parent" class="font-medium">Opción padre</label>
              <select id="parent" [class]="field" [formField]="optionForm.parentId" aria-describedby="level-help">
                <option value="">Ninguna (primer nivel)</option>
                @for (candidate of parentCandidates(); track candidate.id) {
                  <option [value]="candidate.id">{{ candidate.title }}</option>
                }
              </select>
              <p id="level-help" class="text-sm text-muted">Nivel: {{ levelPreview() }} (se calcula según el padre).</p>
            </div>

            @if (failure()) {
              <p class="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger" role="alert">{{ failure() }}</p>
            }
            @if (notice()) {
              <p class="rounded-lg bg-sunken p-3 text-sm font-medium" role="status">{{ notice() }}</p>
            }

            <div class="flex flex-wrap gap-3">
              <button type="submit" [class]="primary" [disabled]="saving()">{{ saving() ? 'Guardando' : 'Guardar opción' }}</button>
              @if (!isNew()) {
                <button type="button" [class]="secondary" (click)="confirmingDelete.set(true)">
                  <app-icon name="trash" /> Eliminar
                </button>
              }
            </div>
          </form>
        </section>
      </div>
    }

    @if (confirmingDelete() && current(); as option) {
      <app-confirm-dialog
        title="Eliminar opción"
        [message]="'¿Eliminar la opción ' + option.title + '? Se quitará de los perfiles y usuarios que la tengan.'"
        [busy]="deleting()"
        (confirmed)="remove(option)"
        (cancelled)="confirmingDelete.set(false)"
      />
    }

    <ng-template #level let-nodes let-depth="depth">
      <ul class="flex flex-col" [class]="depth > 0 ? 'ml-5 border-l border-line pl-2' : ''">
        @for (node of nodes; track node.item.id) {
          <li>
            <button
              type="button"
              class="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left transition hover:bg-primary-soft"
              [class]="selectedKey() === node.item.id ? 'bg-primary-soft font-semibold' : ''"
              [attr.aria-current]="selectedKey() === node.item.id ? 'true' : null"
              (click)="select(node.item.id)"
            >
              <app-icon [name]="iconOf(node.item)" size="size-4" />
              <span class="flex-1">{{ node.item.title }}</span>
              <span class="text-xs text-muted">{{ node.item.routeUrl || 'grupo' }}</span>
            </button>
            @if (node.children.length > 0) {
              <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: node.children, depth: depth + 1 }" />
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class OptionMenuPage {
  protected readonly service = inject(OptionMenuAdminService);
  private readonly sidebar = inject(OptionMenuService);

  protected readonly newKey = NEW;
  protected readonly iconNames = ICON_NAMES;
  protected readonly field = FIELD;
  protected readonly errorText = ERROR_TEXT;
  protected readonly primary = BUTTON_PRIMARY;
  protected readonly secondary = BUTTON_SECONDARY;
  protected readonly danger = BUTTON_DANGER;

  protected readonly selectedKey = signal<number | typeof NEW>(NEW);
  protected readonly isNew = computed(() => this.selectedKey() === NEW);
  protected readonly tree = computed<OptionTreeNode[]>(() => buildOptionTree(this.service.options.value()));
  protected readonly current = computed<OptionMenuItem | undefined>(() =>
    this.service.options.value().find((option) => option.id === this.selectedKey()),
  );

  protected readonly model = linkedSignal<OptionForm>(() => {
    const option = this.current();
    return option
      ? {
          title: option.title,
          description: option.description,
          routeUrl: option.routeUrl,
          icon: option.icon,
          parentId: option.parentId === null ? '' : String(option.parentId),
          positionNumber: option.positionNumber,
        }
      : EMPTY;
  });

  protected readonly optionForm = form(this.model, (path) => {
    required(path.title);
    required(path.positionNumber);
    min(path.positionNumber, 1);
  });

  /** Any other option except the edited one and everything below it, so a parent can never create a cycle. */
  protected readonly parentCandidates = computed(() => {
    const all = this.service.options.value();
    const blocked = this.current() ? subtreeIds(all, this.current()!.id) : new Set<number>();
    return all.filter((option) => !blocked.has(option.id));
  });

  protected readonly levelPreview = computed(() => {
    const parentId = this.model().parentId;
    return levelUnder(parentId === '' ? undefined : this.service.options.value().find((o) => o.id === Number(parentId)));
  });
  protected readonly previewIcon = computed<IconName>(() => {
    const name = this.model().icon;
    return isIconName(name) ? name : 'file';
  });

  protected readonly saving = signal(false);
  protected readonly deleting = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly failure = signal('');
  protected readonly notice = signal('');

  protected readonly titleError = computed(() => {
    const field = this.optionForm.title();
    return field.touched() && field.invalid() ? 'Escribe el título de la opción.' : '';
  });

  protected select(key: number | typeof NEW): void {
    this.selectedKey.set(key);
    this.failure.set('');
    this.notice.set('');
  }

  protected iconOf(option: OptionMenuItem): IconName {
    return isIconName(option.icon) ? option.icon : 'file';
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.failure.set('');
    this.notice.set('');
    void submit(this.optionForm, async () => {
      this.saving.set(true);
      try {
        const input = this.toInput();
        const current = this.current();
        const saved = current ? await this.service.update(current.id, input) : await this.service.create(input);
        this.selectedKey.set(saved.id);
        this.sidebar.menu.reload();
        this.notice.set('Opción guardada.');
      } catch (error) {
        this.failure.set(serverMessage(error) || 'No pudimos guardar la opción.');
      } finally {
        this.saving.set(false);
      }
      return undefined;
    });
  }

  protected async remove(option: OptionMenuItem): Promise<void> {
    this.deleting.set(true);
    this.failure.set('');
    try {
      await this.service.remove(option.id);
      this.sidebar.menu.reload();
      this.selectedKey.set(NEW);
    } catch (error) {
      // 409 when the option still has child options.
      this.failure.set(serverMessage(error) || 'No pudimos eliminar la opción.');
    } finally {
      this.deleting.set(false);
      this.confirmingDelete.set(false);
    }
  }

  private toInput(): OptionMenuInput {
    const { parentId, positionNumber, ...rest } = this.model();
    return { ...rest, positionNumber: Number(positionNumber), parentId: parentId === '' ? null : Number(parentId), level: this.levelPreview() };
  }
}
