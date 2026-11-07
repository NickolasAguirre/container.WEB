import { InjectionToken } from '@angular/core';

/** Base URL of container.API. Override it in `app.config.ts` for other environments. */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});
