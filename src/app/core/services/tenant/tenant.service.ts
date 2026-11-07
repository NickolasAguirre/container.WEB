import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { Service, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { DEFAULT_TENANT, Tenant } from '../../domain/models/tenant.models';
import { brandCss, isHexColor, safeLogoUrl } from './tenant-theme';

const STYLE_ID = 'tenant-theme';
const LOAD_TIMEOUT_MS = 2500;

/** The company branding (name, logo, colors). Falls back to the defaults if the API cannot be reached. */
@Service()
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly document = inject(DOCUMENT);

  private readonly current = signal<Tenant>(DEFAULT_TENANT);

  readonly tenant = this.current.asReadonly();
  readonly systemName = computed(() => this.current().systemName);
  readonly companyName = computed(() => this.current().companyName);
  readonly logoUrl = computed(() => safeLogoUrl(this.current().logoUrl));

  /** Loads the tenant and applies its colors. Never rejects: a failure leaves the defaults in place. */
  async load(): Promise<void> {
    try {
      const loaded = await firstValueFrom(this.http.get<Tenant>(`${this.apiUrl}/tenant`).pipe(timeout(LOAD_TIMEOUT_MS)));
      this.current.set({
        companyName: loaded.companyName || DEFAULT_TENANT.companyName,
        systemName: loaded.systemName || DEFAULT_TENANT.systemName,
        logoUrl: loaded.logoUrl ?? null,
        primaryColor: isHexColor(loaded.primaryColor) ? loaded.primaryColor : DEFAULT_TENANT.primaryColor,
        secondaryColor: isHexColor(loaded.secondaryColor) ? loaded.secondaryColor : DEFAULT_TENANT.secondaryColor,
      });
    } catch {
      this.current.set(DEFAULT_TENANT);
    }
    this.applyColors();
  }

  private applyColors(): void {
    let style = this.document.getElementById(STYLE_ID);
    if (!style) {
      style = this.document.createElement('style');
      style.id = STYLE_ID;
      this.document.head.appendChild(style);
    }
    style.textContent = brandCss(this.current().primaryColor);
  }
}
