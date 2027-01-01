import { Routes } from '@angular/router';

/** Mounted under the public shell (see app.routes.ts). */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'TalentHub — Jobs & Hiring',
    loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'jobs',
    title: 'Find jobs · TalentHub',
    loadComponent: () => import('./job-search/job-search.component').then((m) => m.JobSearchComponent),
  },
  {
    path: 'jobs/:slug',
    title: 'Job · TalentHub',
    loadComponent: () => import('./job-detail/job-detail.component').then((m) => m.JobDetailComponent),
  },
  {
    path: 'companies/:slug',
    title: 'Company · TalentHub',
    loadComponent: () => import('./company-page/company-page.component').then((m) => m.CompanyPageComponent),
  },
];
