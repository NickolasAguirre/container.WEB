import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { AuthService } from '../core/services/auth/auth.service';
import { SessionService } from '../core/services/auth/session.service';
import { Avatar } from '../shared/avatar';

@Component({
  selector: 'app-user-menu',
  imports: [Avatar],
  host: {
    class: 'relative',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'close(true)',
  },
  template: `
    @if (user(); as current) {
      <button
        #trigger
        type="button"
        class="inline-flex min-h-11 items-center gap-2 rounded-lg px-1.5 transition hover:bg-primary-soft active:scale-[0.98] lg:px-2"
        aria-haspopup="menu"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="'Cuenta de ' + current.name"
        (click)="open.set(!open())"
      >
        <app-avatar [name]="current.name" />
        <span class="hidden max-w-32 truncate text-sm font-medium lg:inline">{{ current.name }}</span>
      </button>

      @if (open()) {
        <div
          role="menu"
          aria-label="Cuenta"
          class="absolute right-0 top-full z-30 mt-2 w-64 origin-top-right rounded-xl border border-line bg-surface p-2 shadow-panel"
          animate.enter="menu-enter"
          animate.leave="menu-leave"
        >
          <div class="px-3 py-2">
            <p class="truncate font-semibold">{{ current.name }}</p>
            <p class="truncate text-sm text-muted">{{ current.email }}</p>
          </div>
          <hr class="my-1 border-line" />
          <button
            #firstItem
            role="menuitem"
            type="button"
            class="flex min-h-11 w-full items-center rounded-lg px-3 text-left font-medium transition hover:bg-danger-soft hover:text-danger active:scale-[0.98]"
            (click)="signOut()"
          >
            Cerrar sesión
          </button>
        </div>
      }
    }
  `,
})
export class UserMenu {
  private readonly session = inject(SessionService);
  private readonly auth = inject(AuthService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly firstItem = viewChild<ElementRef<HTMLButtonElement>>('firstItem');

  protected readonly user = this.session.user;
  protected readonly open = signal(false);

  constructor() {
    effect(() => this.firstItem()?.nativeElement.focus());
  }

  protected onDocumentClick(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close(false);
  }

  protected close(returnFocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (returnFocus) this.trigger()?.nativeElement.focus();
  }

  protected async signOut(): Promise<void> {
    this.open.set(false);
    await this.auth.logout();
  }
}
