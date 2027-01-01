import { Routes } from '@angular/router';
import { authGuard } from '@core/auth/auth.guard';
import { roleGuard } from '@core/auth/role.guard';

export const routes: Routes = [
  {
    path: 'candidate',
    canMatch: [authGuard, roleGuard],
    data: { roles: ['CANDIDATE'] },
    loadChildren: () => import('@features/candidate/candidate.routes').then((m) => m.CANDIDATE_ROUTES),
  },
  {
    path: 'recruiter',
    canMatch: [authGuard, roleGuard],
    data: { roles: ['RECRUITER'] },
    loadChildren: () => import('@features/recruiter/recruiter.routes').then((m) => m.RECRUITER_ROUTES),
  },
  {
    path: 'admin',
    canMatch: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    loadChildren: () => import('@features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    loadComponent: () => import('@core/layout/public-shell/public-shell.component').then((m) => m.PublicShellComponent),
    children: [
      { path: '', loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES) },
      { path: '', loadChildren: () => import('@features/public/public.routes').then((m) => m.PUBLIC_ROUTES) },
      {
        path: 'forbidden',
        title: 'Forbidden · TalentHub',
        loadComponent: () => import('@features/errors/forbidden/forbidden.component').then((m) => m.ForbiddenComponent),
      },
      {
        path: '**',
        title: 'Not found · TalentHub',
        loadComponent: () => import('@features/errors/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
];
