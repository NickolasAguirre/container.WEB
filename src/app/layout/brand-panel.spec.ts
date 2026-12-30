import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TenantService } from '../core/services/tenant/tenant.service';
import { BrandPanel } from './brand-panel';

function render(save: () => Promise<void> = () => Promise.resolve()) {
  const tenant = {
    tenant: signal({ primaryColor: '#112233', secondaryColor: '#445566' }),
    previewBrandColors: vi.fn(),
    saveBrandColors: vi.fn(save),
  };
  TestBed.configureTestingModule({ providers: [{ provide: TenantService, useValue: tenant }] });
  const fixture = TestBed.createComponent(BrandPanel);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const button = (name: string) =>
    [...el.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === name)!;
  const click = async (name: string) => {
    button(name).click();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { el, tenant, button, click, dialog: () => el.querySelector('[role="dialog"]') };
}

describe('BrandPanel', () => {
  it('previews the chosen colors and restores the saved ones on cancel', async () => {
    const t = render();
    await t.click('Personalizar');
    expect(t.button('Guardar').disabled).toBe(true);
    await t.click('Azul, principal');
    expect(t.tenant.previewBrandColors).toHaveBeenLastCalledWith({ primaryColor: '#2563eb', secondaryColor: '#445566' });
    await t.click('Cancelar');
    expect(t.tenant.previewBrandColors).toHaveBeenLastCalledWith(null);
    expect(t.tenant.saveBrandColors).not.toHaveBeenCalled();
    expect(t.dialog()).toBeNull();
  });

  it('lets the client pick a secondary color apart from the primary one', async () => {
    const t = render();
    await t.click('Personalizar');
    await t.click('Azul, secundario');
    expect(t.tenant.previewBrandColors).toHaveBeenLastCalledWith({ primaryColor: '#112233', secondaryColor: '#2563eb' });
  });

  it('saves both colors and closes', async () => {
    const t = render();
    await t.click('Personalizar');
    await t.click('Azul, principal');
    await t.click('Guardar');
    expect(t.tenant.saveBrandColors).toHaveBeenCalledWith({ primaryColor: '#2563eb', secondaryColor: '#445566' });
    expect(t.dialog()).toBeNull();
  });

  it('keeps the dialog open and says so when saving fails', async () => {
    const t = render(() => Promise.reject(new Error('boom')));
    await t.click('Personalizar');
    await t.click('Azul, principal');
    await t.click('Guardar');
    expect(t.el.querySelector('[role="alert"]')?.textContent).toContain('No pudimos guardar los colores');
    expect(t.dialog()).not.toBeNull();
  });
});
