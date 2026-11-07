import { httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { API_URL } from '../../config/api-url';
import { MenuNode } from '../../domain/models/menu.models';
import { SessionService } from '../auth/session.service';
const STORAGE_KEY = 'session';

/** The signed-in user's menu tree, loaded from container.API once there is a session. */
@Service()
export class OptionMenuService {
  private readonly apiUrl = inject(API_URL);
  private readonly session = inject(SessionService);

  readonly menu = httpResource<MenuNode[]>(() =>{
    const user = this.session.user();
    const token = this.session.token();
    if (user === null) return;

    return {
      url: `${this.apiUrl}/user/${encodeURIComponent(user?.id ?? "")}/menu` ,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  },
  { defaultValue: [] },
);
}
