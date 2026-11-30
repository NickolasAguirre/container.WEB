import { Routes } from '@angular/router';
import { BUSINESS_MODULES } from './core/modules/module-registry';
import { homeRedirect, moduleEnabled } from './core/modules/module.guards';
import { authGuard, guestGuard } from './core/services/auth/auth.guard';
import { Shell } from './layout/shell';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'olvide-contrasena',
    title: 'Recuperar contraseña',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/forgot-password-page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [homeRedirect], children: [] },
      {
        path: 'seguridad',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
          {
            path: 'perfiles',
            title: 'Perfiles',
            loadComponent: () => import('./features/security/profiles/profile-list-page').then((m) => m.ProfileListPage),
          },
          {
            path: 'perfiles/:id',
            title: 'Perfil',
            loadComponent: () => import('./features/security/profiles/profile-detail-page').then((m) => m.ProfileDetailPage),
          },
          {
            path: 'opciones-menu',
            title: 'Opciones de menú',
            loadComponent: () => import('./features/security/option-menus/option-menu-page').then((m) => m.OptionMenuPage),
          },
          {
            path: 'usuarios',
            title: 'Usuarios',
            loadComponent: () => import('./features/security/users/user-list-page').then((m) => m.UserListPage),
          },
          {
            path: 'usuarios/:id',
            title: 'Usuario',
            loadComponent: () => import('./features/security/users/user-detail-page').then((m) => m.UserDetailPage),
          },
        ],
      },
      // Each business module is mounted only for tenants that have it enabled.
      ...BUSINESS_MODULES.map((module) => ({ path: '', canMatch: [moduleEnabled(module.code)], loadChildren: module.load })),
      {
        path: '**',
        title: 'No encontrado',
        loadComponent: () => import('./features/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
