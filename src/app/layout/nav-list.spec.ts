import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuNode } from '../core/domain/models/menu.models';
import { OptionMenuService } from '../core/services/optionMenu/option-menu.service';
import { NavList } from './nav-list';

const TREE: MenuNode[] = [
  { id: 1, title: 'Inicio', description: '', routeUrl: '/', icon: 'dashboard', level: 1, positionNumber: 1, parentId: null, children: [] },
  {
    id: 2,
    title: 'Seguridad',
    description: '',
    routeUrl: '',
    icon: 'check',
    level: 1,
    positionNumber: 2,
    parentId: null,
    children: [
      { id: 3, title: 'Usuarios', description: '', routeUrl: '/seguridad/usuarios', icon: 'table', level: 2, positionNumber: 1, parentId: 2, children: [] },
    ],
  },
];

function render(menu: { value: MenuNode[]; loading?: boolean; error?: unknown }) {
  const reload = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: OptionMenuService,
        useValue: {
          menu: {
            value: signal(menu.value),
            isLoading: signal(menu.loading ?? false),
            error: signal(menu.error),
            reload,
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(NavList);
  fixture.detectChanges();
  return { fixture, reload, el: fixture.nativeElement as HTMLElement };
}

describe('NavList', () => {
  it('renders the options and the children of a group', () => {
    const { el } = render({ value: TREE });

    const text = el.textContent ?? '';
    expect(text).toContain('Inicio');
    expect(text).toContain('Seguridad');
    expect(text).toContain('Usuarios');
    expect(el.querySelector('a[href="/seguridad/usuarios"]')).not.toBeNull();
  });

  it('collapses and expands a group from its button', () => {
    const { fixture, el } = render({ value: TREE });
    const button = el.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
    expect(button.getAttribute('aria-expanded')).toBe('true');

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(el.textContent).not.toContain('Usuarios');

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(el.textContent).toContain('Usuarios');
  });

  it('announces the loading state', () => {
    const { el } = render({ value: [], loading: true });

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Cargando');
  });

  it('shows an error with a retry that reloads the menu', () => {
    const { el, reload } = render({ value: [], error: new Error('boom') });

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();

    expect(reload).toHaveBeenCalledOnce();
  });
});
