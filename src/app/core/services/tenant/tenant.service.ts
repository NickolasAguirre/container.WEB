import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { Service, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { DEFAULT_TENANT, Tenant } from '../../domain/models/tenant.models';
import { isTenantCode } from './tenant-code';
import { slugFromHostname } from './tenant-slug';
import { brandCss, isHexColor, safeLogoUrl } from './tenant-theme';

const STYLE_ID = 'tenant-theme';
const LOAD_TIMEOUT_MS = 2500;

/**
 * The company the page belongs to: its subdomain (`slug`) picks the tenant and `GET /tenant?slug=` gives its
 * branding. Falls back to the defaults if the API cannot be reached. Nothing is persisted: after login the
 * tenant that counts is the one in the token.
 */
@Service()
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly document = inject(DOCUMENT);

  private readonly current = signal<Tenant>(DEFAULT_TENANT);
  private readonly resolved = signal(false);
  private readonly missing = signal(false);

  readonly tenant = this.current.asReadonly();
  /** The tenant identifier the API gave for this host; the defaults' one while it has not answered. */
  readonly code = computed(() => this.current().code);
  readonly systemName = computed(() => this.current().systemName);
  readonly companyName = computed(() => this.current().companyName);
  readonly logoUrl = computed(() => safeLogoUrl(this.current().logoUrl));
  /** The subdomain the page was opened on, or null on a bare host (localhost, an IP). */
  readonly slug = signal<string | null>(slugFromHostname(this.document.location?.hostname ?? ''));
  /** True once the API identified the tenant of this host (so its `code` can be trusted, not just a fallback). */
  readonly isResolved = this.resolved.asReadonly();
  /** True when the API says no tenant owns this subdomain. */
  readonly notFound = this.missing.asReadonly();

  /** Loads the tenant and applies its colors. Never rejects: a failure leaves the defaults in place. */
  async load(): Promise<void> {
    const slug = this.slug();
    this.resolved.set(false);
    this.missing.set(false);
    try {
      const loaded = await firstValueFrom(
        this.http.get<Tenant>(`${this.apiUrl}/tenant`, { params: slug ? { slug } : {} }).pipe(timeout(LOAD_TIMEOUT_MS)),
      );
      if (!isTenantCode(loaded.code)) throw new Error('The tenant has no valid code');
      this.current.set({
        code: loaded.code,
        companyName: loaded.companyName || DEFAULT_TENANT.companyName,
        systemName: loaded.systemName || DEFAULT_TENANT.systemName,
        logoUrl: loaded.logoUrl ?? null,
        primaryColor: isHexColor(loaded.primaryColor) ? loaded.primaryColor : DEFAULT_TENANT.primaryColor,
        secondaryColor: isHexColor(loaded.secondaryColor) ? loaded.secondaryColor : DEFAULT_TENANT.secondaryColor,
      });
      this.resolved.set(true);
    } catch (error) {
      this.current.set(DEFAULT_TENANT);
      this.missing.set(error instanceof HttpErrorResponse && error.status === 404);
    }
    this.applyColors();
  }

  /** Guarda los colores de marca (principal y secundario) del negocio de la sesión y los aplica de inmediato. Rechaza si la API no los acepta. */
  async saveBrandColors(colors: { primaryColor: string; secondaryColor: string }): Promise<void> {
    const { primaryColor, secondaryColor } = colors;
    if (!isHexColor(primaryColor) || !isHexColor(secondaryColor)) throw new Error('El color debe ser #RRGGBB');
    const saved = await firstValueFrom(this.http.patch<Tenant>(`${this.apiUrl}/tenant/brand`, { primaryColor, secondaryColor }));
    this.current.update((tenant) => ({
      ...tenant,
      primaryColor: isHexColor(saved.primaryColor) ? saved.primaryColor : primaryColor,
      secondaryColor: isHexColor(saved.secondaryColor) ? saved.secondaryColor : secondaryColor,
    }));
    this.applyColors();
  }

  /** Vista previa de los colores sin guardarlos (`null` quita la vista previa y vuelve a los del negocio). */
  previewBrandColors(colors: { primaryColor: string; secondaryColor: string } | null): void {
    const { primaryColor, secondaryColor } = this.current();
    const primary = colors !== null && isHexColor(colors.primaryColor) ? colors.primaryColor : primaryColor;
    const secondary = colors !== null && isHexColor(colors.secondaryColor) ? colors.secondaryColor : secondaryColor;
    const style = this.document.getElementById(STYLE_ID);
    if (style) style.textContent = brandCss(primary, secondary);
  }

  private applyColors(): void {
    let style = this.document.getElementById(STYLE_ID);
    if (!style) {
      style = this.document.createElement('style');
      style.id = STYLE_ID;
      this.document.head.appendChild(style);
    }
    style.textContent = brandCss(this.current().primaryColor, this.current().secondaryColor);
  }
}
