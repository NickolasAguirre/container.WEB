import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { BUTTON_DANGER, BUTTON_SECONDARY } from './ui';

/**
 * Modal confirmation on the native `<dialog>`, which traps focus, closes on Escape and returns focus to the
 * button that opened it. Render it with `@if`; it opens itself.
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog
      #dialog
      class="m-auto w-[min(92vw,26rem)] rounded-xl bg-surface p-6 text-fg shadow-panel backdrop:bg-black/55"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      (cancel)="$event.preventDefault(); cancelled.emit()"
    >
      <h2 id="confirm-title" class="text-lg font-semibold">{{ title() }}</h2>
      <p id="confirm-message" class="mt-2 text-muted">{{ message() }}</p>
      <div class="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" [class]="secondary" [disabled]="busy()" (click)="cancelled.emit()">Cancelar</button>
        <button type="button" [class]="danger" [disabled]="busy()" (click)="confirmed.emit()">
          {{ busy() ? 'Eliminando' : confirmLabel() }}
        </button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Eliminar');
  readonly busy = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly secondary = BUTTON_SECONDARY;
  protected readonly danger = BUTTON_DANGER;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }
}
