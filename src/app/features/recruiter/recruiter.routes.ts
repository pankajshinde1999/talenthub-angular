import { Routes } from '@angular/router';
import { RecruiterShellComponent } from '@core/layout/recruiter-shell/recruiter-shell.component';
import { unsavedChangesGuard } from '@core/guards/unsaved-changes.guard';

const editor = () => import('./job-editor/job-editor.component').then((m) => m.JobEditorComponent);

export const RECRUITER_ROUTES: Routes = [
  {
    path: '',
    component: RecruiterShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Dashboard · TalentHub',
        loadComponent: () => import('./dashboard/recruiter-dashboard.component').then((m) => m.RecruiterDashboardComponent),
      },
      {
        path: 'jobs',
        title: 'Jobs · TalentHub',
        loadComponent: () => import('./jobs/jobs-list.component').then((m) => m.JobsListComponent),
      },
      { path: 'jobs/new', title: 'New job · TalentHub', canDeactivate: [unsavedChangesGuard], loadComponent: editor },
      { path: 'jobs/:id/edit', title: 'Edit job · TalentHub', canDeactivate: [unsavedChangesGuard], loadComponent: editor },
      {
        path: 'jobs/:id/pipeline',
        title: 'Pipeline · TalentHub',
        loadComponent: () => import('./pipeline/pipeline-page/pipeline-page.component').then((m) => m.PipelinePageComponent),
      },
      {
        path: 'applications/:id',
        title: 'Applicant · TalentHub',
        loadComponent: () =>
          import('./pipeline/applicant-detail/applicant-detail.component').then((m) => m.ApplicantDetailComponent),
      },
      {
        path: 'interviews',
        title: 'Interviews · TalentHub',
        loadComponent: () => import('./interviews/interviews-page/interviews-page.component').then((m) => m.InterviewsPageComponent),
      },
      {
        path: 'company',
        title: 'Company profile · TalentHub',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./company/company-profile.component').then((m) => m.CompanyProfileComponent),
      },
    ],
  },
];
