import { TestBed } from '@angular/core/testing';
import { OptionMenuItem } from '../../../core/domain/models/security.models';
import { OptionTreePicker } from './option-tree-picker';

const option = (id: number, title: string, parentId: number | null): OptionMenuItem => ({
  id,
  title,
  description: '',
  routeUrl: '',
  icon: 'file',
  level: parentId === null ? 1 : 2,
  positionNumber: id,
  parentId,
});

const OPTIONS = [option(1, 'Seguridad', null), option(2, 'Usuarios', 1), option(3, 'Perfiles', 1)];

function render(selected: readonly number[] = []) {
  const fixture = TestBed.createComponent(OptionTreePicker);
  fixture.componentRef.setInput('options', OPTIONS);
  fixture.componentRef.setInput('selected', selected);
  fixture.detectChanges();
  return fixture;
}

const boxes = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

describe('OptionTreePicker', () => {
  it('shows one checkbox per option, nested, inside a labelled fieldset', () => {
    const root: HTMLElement = render().nativeElement;

    expect(root.querySelector('legend')?.textContent).toContain('Opciones de menú');
    expect(boxes(root)).toHaveLength(3);
    expect(root.querySelectorAll('ul ul')).toHaveLength(1);
  });

  it('checks the selected options', () => {
    const root: HTMLElement = render([2]).nativeElement;
    expect(boxes(root).map((box) => box.checked)).toEqual([false, true, false]);
  });

  it('adds an option to the selection when it is checked, and removes it when unchecked', () => {
    const fixture = render([2]);
    const root: HTMLElement = fixture.nativeElement;

    const perfiles = boxes(root)[2];
    perfiles.checked = true;
    perfiles.dispatchEvent(new Event('change'));
    expect([...fixture.componentInstance.selected()].sort()).toEqual([2, 3]);

    const usuarios = boxes(root)[1];
    usuarios.checked = false;
    usuarios.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.selected()).toEqual([3]);
  });

  it('does not check the children when a parent is checked', () => {
    const fixture = render();
    const seguridad = boxes(fixture.nativeElement)[0];
    seguridad.checked = true;
    seguridad.dispatchEvent(new Event('change'));

    expect(fixture.componentInstance.selected()).toEqual([1]);
  });

  it('marks a parent that is only included through a checked child', () => {
    const root: HTMLElement = render([2]).nativeElement;
    expect(root.textContent).toContain('incluida por sus hijas');
  });

  it('does not mark anything when nothing is selected', () => {
    const root: HTMLElement = render([]).nativeElement;
    expect(root.textContent).not.toContain('incluida por sus hijas');
  });

  it('disables every checkbox through the fieldset when disabled', () => {
    const fixture = TestBed.createComponent(OptionTreePicker);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('fieldset')?.disabled).toBe(true);
  });

  it('explains when there are no options', () => {
    const fixture = TestBed.createComponent(OptionTreePicker);
    fixture.componentRef.setInput('options', []);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Todavía no hay opciones de menú');
  });
});
