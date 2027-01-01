import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { tap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '@core/services/notification.service';
import { ApplyDialogComponent, ApplyDialogData } from './apply-dialog/apply-dialog.component';
import { AuthStore } from '@core/auth/auth.store';
import { CompanyLogoComponent } from '@shared/components/company-logo/company-logo.component';
import { SkillChipsComponent } from '@shared/components/skill-chips/skill-chips.component';
import { RichTextComponent } from '@shared/components/rich-text/rich-text.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { SalaryRangePipe } from '@shared/pipes/salary-range.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { JobDetail } from '@shared/models/job.models';
import { PublicJobsApi } from '../data-access/public-jobs.api';
import { SimilarJobsComponent } from './similar-jobs/similar-jobs.component';

type ApplyState = 'login' | 'verify' | 'closed' | 'applied' | 'apply' | 'hidden';

@Component({
  selector: 'app-job-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressBarModule,
    CompanyLogoComponent,
    SkillChipsComponent,
    RichTextComponent,
    EmptyStateComponent,
    SalaryRangePipe,
    EnumLabelPipe,
    TimeAgoPipe,
    IstDatePipe,
    SimilarJobsComponent,
  ],
  templateUrl: './job-detail.component.html',
  styleUrl: './job-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetailComponent {
  /** route param :slug (withComponentInputBinding) */
  readonly slug = input.required<string>();

  private readonly api = inject(PublicJobsApi);
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedJobsService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  protected readonly job = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.detail(params).pipe(tap((j) => this.title.setTitle(`${j.title} · ${j.company.name} · TalentHub`))),
  });

  /** State-aware Apply button: Apply / Applied on … / Closed / Login to apply / Verify email to apply. */
  protected readonly applyState = computed<ApplyState>(() => {
    const j = this.job.value();
    if (!j) return 'hidden';
    if (!this.auth.isAuthenticated()) return 'login';
    if (!this.auth.hasAnyRole('CANDIDATE')) return 'hidden';
    if (j.appliedAt) return 'applied';
    if (!j.acceptingApplications) return 'closed';
    if (!this.auth.emailVerified()) return 'verify';
    return 'apply';
  });

  protected readonly isSaved = computed(() => {
    const j = this.job.value();
    return j ? this.saved.isSaved(j.id, j.isSaved) : false;
  });

  toggleSave(j: JobDetail) {
    this.saved.toggle(j.id, this.isSaved());
  }

  openApply(j: JobDetail) {
    const data: ApplyDialogData = { jobId: j.id, title: j.title, companyName: j.company.name };
    this.dialog
      .open<ApplyDialogComponent, ApplyDialogData, string>(ApplyDialogComponent, { data, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((appliedAt) => {
        if (!appliedAt) return;
        this.job.update((cur) => (cur ? { ...cur, appliedAt } : cur));
        this.notify.success('Application submitted — good luck!');
      });
  }

  loginToApply() {
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }
}
