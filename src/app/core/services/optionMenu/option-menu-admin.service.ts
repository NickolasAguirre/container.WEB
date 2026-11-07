import { HttpClient, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { OptionMenuInput, OptionMenuItem } from '../../domain/models/security.models';

/** Menu option master (`/option-menu`). The sidebar's own menu is `OptionMenuService`. */
@Service()
export class OptionMenuAdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  readonly options = httpResource<OptionMenuItem[]>(() => `${this.apiUrl}/option-menu`, { defaultValue: [] });

  async create(input: OptionMenuInput): Promise<OptionMenuItem> {
    const created = await firstValueFrom(this.http.post<OptionMenuItem>(`${this.apiUrl}/option-menu`, input));
    this.options.reload();
    return created;
  }

  async update(id: number, input: OptionMenuInput): Promise<OptionMenuItem> {
    const updated = await firstValueFrom(this.http.patch<OptionMenuItem>(`${this.apiUrl}/option-menu/${id}`, input));
    this.options.reload();
    return updated;
  }

  async remove(id: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/option-menu/${id}`));
    this.options.reload();
  }
}
