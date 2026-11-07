import { Service, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TenantService } from './tenant.service';

/** Page titles end with the company's system name: "Perfiles · Mi sistema". */
@Service()
export class TenantTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly tenant = inject(TenantService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    const system = this.tenant.systemName();
    this.title.setTitle(page ? `${page} · ${system}` : system);
  }
}
