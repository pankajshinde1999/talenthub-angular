import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthStore } from '@core/auth/auth.store';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { CandidateApi } from '../data-access/candidate.api';
import { SECTION_LABELS } from '../models/candidate.models';

/** Candidate home: completeness, recommended jobs (skill match), upcoming interviews, application summary. */
@Component({
  selector: 'app-candidate-dashboard',
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    PageHeaderComponent,
    JobCardComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
  ],
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CandidateDashboardComponent {
  private readonly api = inject(CandidateApi);
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedJobsService);
  protected readonly labels = SECTION_LABELS;

  protected readonly completeness = rxResource({ stream: () => this.api.completeness() });
  protected readonly recommended = rxResource({ stream: () => this.api.recommended(6) });
  protected readonly interviews = rxResource({ stream: () => this.api.interviews() });
  protected readonly applications = rxResource({ stream: () => this.api.applications(1, 50).pipe(map((r) => r.data)) });

  protected readonly firstName = computed(() => this.auth.user()?.fullName.split(' ')[0] ?? '');
  protected readonly upcoming = computed(() =>
    (this.interviews.value() ?? [])
      .filter((i) => i.status === 'SCHEDULED' && new Date(i.scheduledAt).getTime() > Date.now())
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
      .slice(0, 3),
  );
  protected readonly stats = computed(() => {
    const apps = this.applications.value() ?? [];
    return {
      active: apps.filter((a) => !['HIRED', 'REJECTED', 'WITHDRAWN'].includes(a.stage)).length,
      interviewing: apps.filter((a) => a.stage === 'INTERVIEW').length,
      offers: apps.filter((a) => a.stage === 'OFFER' || a.stage === 'HIRED').length,
    };
  });
}
