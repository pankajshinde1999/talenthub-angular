import { Routes } from '@angular/router';
import { CandidateShellComponent } from '@core/layout/candidate-shell/candidate-shell.component';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';
import { ProfileStore } from './data-access/profile.store';

export const CANDIDATE_ROUTES: Routes = [
  {
    path: '',
    component: CandidateShellComponent,
    providers: [ProfileStore],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Dashboard · TalentHub',
        loadComponent: () => import('./dashboard/candidate-dashboard.component').then((m) => m.CandidateDashboardComponent),
      },
      {
        path: 'profile',
        title: 'My profile · TalentHub',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'applications',
        title: 'My applications · TalentHub',
        loadComponent: () => import('./applications/my-applications.component').then((m) => m.MyApplicationsComponent),
      },
      {
        path: 'saved',
        title: 'Saved jobs · TalentHub',
        loadComponent: () => import('./saved-jobs/saved-jobs.component').then((m) => m.SavedJobsComponent),
      },
      {
        path: 'interviews',
        title: 'Interviews · TalentHub',
        loadComponent: () => import('./interviews/candidate-interviews.component').then((m) => m.CandidateInterviewsComponent),
      },
    ],
  },
];
