import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, model } from '@angular/core';
import { OptionMenuItem } from '../../../core/domain/models/security.models';
import { OptionTreeNode, buildOptionTree, implicitAncestors } from './option-tree';

/**
 * Picks menu options from the whole tree with native checkboxes (keyboard and screen reader friendly).
 * Checking a parent does not check its children. An option whose descendants are checked but which is not
 * checked itself is marked "incluida": the final menu adds it so the tree stays navigable.
 */
@Component({
  selector: 'app-option-tree-picker',
  imports: [NgTemplateOutlet],
  template: `
    <fieldset class="flex flex-col gap-2" [disabled]="disabled()">
      <legend class="font-medium">{{ legend() }}</legend>
      @if (tree().length === 0) {
        <p class="text-muted">Todavía no hay opciones de menú.</p>
      } @else {
        <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: tree(), depth: 0 }" />
      }
    </fieldset>

    <ng-template #level let-nodes let-depth="depth">
      <ul class="flex flex-col" [class]="depth > 0 ? 'ml-6 border-l border-line pl-3' : ''">
        @for (node of nodes; track node.item.id) {
          <li>
            <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-primary-soft">
              <input
                type="checkbox"
                class="size-5 accent-primary"
                [checked]="isSelected(node.item.id)"
                (change)="toggle(node.item.id, $any($event.target).checked)"
              />
              <span>{{ node.item.title }}</span>
              @if (implicit().has(node.item.id)) {
                <span class="rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-muted">incluida por sus hijas</span>
              }
            </label>
            @if (node.children.length > 0) {
              <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: node.children, depth: depth + 1 }" />
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
})
export class OptionTreePicker {
  readonly options = input.required<readonly OptionMenuItem[]>();
  readonly selected = model<readonly number[]>([]);
  readonly legend = input('Opciones de menú');
  readonly disabled = input(false);

  protected readonly tree = computed<OptionTreeNode[]>(() => buildOptionTree(this.options()));
  protected readonly implicit = computed(() => implicitAncestors(this.options(), this.selected()));
  private readonly chosen = computed(() => new Set(this.selected()));

  protected isSelected(id: number): boolean {
    return this.chosen().has(id);
  }

  protected toggle(id: number, checked: boolean): void {
    const next = new Set(this.selected());
    if (checked) next.add(id);
    else next.delete(id);
    this.selected.set([...next]);
  }
}
