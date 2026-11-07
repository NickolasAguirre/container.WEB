import { loadRemoteModule } from '@angular-architects/native-federation';
import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/services/auth/auth.guard';
import { Shell } from './layout/shell';

/**
 * Routes of the federated business module. If it cannot be loaded (server down, network), the shell
 * stays usable and shows an explanation instead of a blank page.
 */
const loadBusinessModule = () =>
  loadRemoteModule('whatsapp-chat-bot-WEB', './Routes')
    .then((module) => module.routes as Routes)
    .catch((): Routes => [
      {
        path: '**',
        title: 'Sección no disponible',
        loadComponent: () => import('./features/remote-unavailable-page').then((m) => m.RemoteUnavailablePage),
      },
    ]);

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
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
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
      { path: '', loadChildren: loadBusinessModule },
      {
        path: '**',
        title: 'No encontrado',
        loadComponent: () => import('./features/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
