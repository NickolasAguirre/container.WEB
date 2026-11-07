import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { OptionMenuService } from '../core/services/optionMenu/option-menu.service';
import { Icon } from '../shared/icon';
import { NavLink, toNavLinks } from './nav-links';

const ITEM =
  "relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-medium text-muted transition duration-200 before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:origin-center before:scale-y-0 before:rounded-full before:bg-primary before:transition-transform before:duration-300 before:ease-out before:content-[''] hover:bg-primary-soft hover:text-fg active:scale-[0.98]";

@Component({
  selector: 'app-nav-list',
  imports: [RouterLink, RouterLinkActive, Icon, NgTemplateOutlet],
  template: `
    <nav aria-label="Principal">
      @if (menu.isLoading()) {
        <p role="status" class="px-3 text-sm text-muted">Cargando menú…</p>
      } @else if (menu.error()) {
        <div role="alert" class="flex flex-col gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger">
          <p>No se pudo cargar el menú.</p>
          <button
            type="button"
            class="min-h-11 self-start rounded-lg px-3 font-medium underline transition active:scale-[0.98]"
            (click)="menu.reload()"
          >
            Reintentar
          </button>
        </div>
      } @else {
        <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: links(), depth: 0 }" />
      }
    </nav>

    <ng-template #level let-items let-depth="depth">
      <ul class="flex flex-col gap-1" [class]="depth > 0 ? 'mt-1 md:pl-0 lg:pl-4' : ''">
        @for (link of items; track link.id) {
          <li>
            @if (link.children.length > 0) {
              <button
                type="button"
                [class]="itemClass + (rail() ? ' md:justify-center lg:justify-start' : '')"
                [attr.aria-expanded]="!isCollapsed(link)"
                [attr.aria-controls]="'nav-group-' + link.id"
                (click)="toggle(link)"
              >
                <app-icon [name]="link.icon" />
                <span class="flex-1 text-left" [class]="rail() ? 'md:sr-only lg:not-sr-only' : ''">{{ link.label }}</span>
                <app-icon
                  name="arrow-down"
                  size="size-4"
                  [class]="(isCollapsed(link) ? '-rotate-90 ' : '') + (rail() ? 'md:hidden lg:inline-flex' : '')"
                />
              </button>
              @if (!isCollapsed(link)) {
                <div [id]="'nav-group-' + link.id">
                  <ng-container
                    [ngTemplateOutlet]="level"
                    [ngTemplateOutletContext]="{ $implicit: link.children, depth: depth + 1 }"
                  />
                </div>
              }
            } @else if (link.path) {
              <a
                [routerLink]="link.path"
                routerLinkActive="bg-primary-soft text-primary before:scale-y-100"
                ariaCurrentWhenActive="page"
                (click)="navigated.emit()"
                [class]="itemClass + (rail() ? ' md:justify-center lg:justify-start' : '')"
              >
                <app-icon [name]="link.icon" />
                <span [class]="rail() ? 'md:sr-only lg:not-sr-only' : ''">{{ link.label }}</span>
              </a>
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class NavList {
  protected readonly menu = inject(OptionMenuService).menu;
  protected readonly links = computed(() => toNavLinks(this.menu.value()));
  protected readonly itemClass = ITEM;
  private readonly collapsed = signal<ReadonlySet<number>>(new Set());

  readonly rail = input(false);
  readonly navigated = output<void>();

  protected isCollapsed(link: NavLink): boolean {
    return this.collapsed().has(link.id);
  }

  protected toggle(link: NavLink): void {
    this.collapsed.update((current) => {
      const next = new Set(current);
      if (!next.delete(link.id)) next.add(link.id);
      return next;
    });
  }
}
