import { HttpClient, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { MenuNode } from '../../domain/models/menu.models';
import {
  OptionMenuItem,
  Profile,
  UserCreateInput,
  UserSummary,
  UserUpdateInput,
} from '../../domain/models/security.models';

/** User master, and the profiles and extra menu options of each user. */
@Service()
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  readonly users = httpResource<UserSummary[]>(() => `${this.apiUrl}/user`, { defaultValue: [] });

  private url(userId: string, path = ''): string {
    return `${this.apiUrl}/user/${encodeURIComponent(userId)}${path}`;
  }

  get(id: string): Promise<UserSummary> {
    return firstValueFrom(this.http.get<UserSummary>(this.url(id)));
  }

  async create(input: UserCreateInput): Promise<UserSummary> {
    // The API still reads a `person` object from the create body, though it does not store it.
    const created = await firstValueFrom(this.http.post<UserSummary>(`${this.apiUrl}/user`, { ...input, person: {} }));
    this.users.reload();
    return created;
  }

  async update(id: string, input: UserUpdateInput): Promise<UserSummary> {
    const body = { email: input.email, active: input.active, ...(input.password ? { password: input.password } : {}) };
    const updated = await firstValueFrom(this.http.patch<UserSummary>(this.url(id), body));
    this.users.reload();
    return updated;
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(this.url(id)));
    this.users.reload();
  }

  async profileIds(userId: string): Promise<number[]> {
    const profiles = await firstValueFrom(this.http.get<Profile[]>(this.url(userId, '/profile')));
    return profiles.map((profile) => profile.id);
  }

  setProfiles(userId: string, ids: readonly number[]): Promise<void> {
    return firstValueFrom(this.http.put<void>(this.url(userId, '/profile'), { ids }));
  }

  /** Ids of the options assigned directly to the user (not the ones that come from profiles). */
  async optionIds(userId: string): Promise<number[]> {
    const options = await firstValueFrom(this.http.get<OptionMenuItem[]>(this.url(userId, '/option-menu')));
    return options.map((option) => option.id);
  }

  setOptions(userId: string, ids: readonly number[]): Promise<void> {
    return firstValueFrom(this.http.put<void>(this.url(userId, '/option-menu'), { ids }));
  }

  /** The user's final menu: profile options plus direct options. */
  finalMenu(userId: string): Promise<MenuNode[]> {
    return firstValueFrom(this.http.get<MenuNode[]>(this.url(userId, '/menu')));
  }
}
