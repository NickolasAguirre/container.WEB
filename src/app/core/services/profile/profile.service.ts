import { HttpClient, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../config/api-url';
import { OptionMenuItem, Profile, ProfileInput } from '../../domain/models/security.models';

/** Profile master and the menu options of each profile. */
@Service()
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  readonly profiles = httpResource<Profile[]>(() => `${this.apiUrl}/profile`, { defaultValue: [] });

  get(id: number): Promise<Profile> {
    return firstValueFrom(this.http.get<Profile>(`${this.apiUrl}/profile/${id}`));
  }

  async create(input: ProfileInput): Promise<Profile> {
    const created = await firstValueFrom(
      this.http.post<Profile>(`${this.apiUrl}/profile`, { name: input.name, description: input.description }),
    );
    // The create endpoint takes no `active`: a new profile starts active, so only an inactive one needs a second call.
    const saved = input.active ? created : await this.update(created.id, input);
    this.profiles.reload();
    return saved;
  }

  async update(id: number, input: ProfileInput): Promise<Profile> {
    const updated = await firstValueFrom(this.http.patch<Profile>(`${this.apiUrl}/profile/${id}`, input));
    this.profiles.reload();
    return updated;
  }

  async remove(id: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/profile/${id}`));
    this.profiles.reload();
  }

  /** Ids of the options assigned to the profile. */
  async optionIds(profileId: number): Promise<number[]> {
    const options = await firstValueFrom(this.http.get<OptionMenuItem[]>(`${this.apiUrl}/profile/${profileId}/option-menu`));
    return options.map((option) => option.id);
  }

  /** Leaves exactly `ids` as the profile's options. */
  setOptions(profileId: number, ids: readonly number[]): Promise<void> {
    return firstValueFrom(this.http.put<void>(`${this.apiUrl}/profile/${profileId}/option-menu`, { ids }));
  }
}
