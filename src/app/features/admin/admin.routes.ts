import { Routes } from '@angular/router';
import { AdminShellComponent } from '@core/layout/admin-shell/admin-shell.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Admin · TalentHub',
        loadComponent: () => import('./overview/admin-overview.component').then((m) => m.AdminOverviewComponent),
      },
      {
        path: 'companies',
        title: 'Companies · Admin',
        loadComponent: () => import('./companies/admin-companies.component').then((m) => m.AdminCompaniesComponent),
      },
      {
        path: 'users',
        title: 'Users · Admin',
        loadComponent: () => import('./users/admin-users.component').then((m) => m.AdminUsersComponent),
      },
      {
        path: 'jobs',
        title: 'Jobs · Admin',
        loadComponent: () => import('./jobs/admin-jobs.component').then((m) => m.AdminJobsComponent),
      },
      {
        path: 'emails',
        title: 'Email outbox · Admin',
        loadComponent: () => import('./emails/admin-emails.component').then((m) => m.AdminEmailsComponent),
      },
    ],
  },
];
