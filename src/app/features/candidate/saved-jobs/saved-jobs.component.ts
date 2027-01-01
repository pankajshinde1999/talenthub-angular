import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotificationService } from '@core/services/notification.service';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { CandidateApi } from '../data-access/candidate.api';

@Component({
  selector: 'app-saved-jobs',
  imports: [
    RouterLink,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    JobCardComponent,
    TimeAgoPipe,
  ],
  templateUrl: './saved-jobs.component.html',
  styleUrl: './saved-jobs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SavedJobsComponent {
  private readonly api = inject(CandidateApi);
  private readonly notify = inject(NotificationService);

  protected readonly page = signal(1);
  protected readonly jobs = rxResource({
    params: () => this.page(),
    stream: ({ params }) => this.api.savedJobs(params, 10),
  });

  unsave(jobId: string) {
    this.api.unsave(jobId).subscribe(() => {
      this.notify.info('Removed from saved jobs');
      const res = this.jobs.value();
      // last item on a page > 1 → go back one page; otherwise reload in place
      if (res && res.data.length === 1 && this.page() > 1) this.page.update((p) => p - 1);
      else this.jobs.reload();
    });
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }
}
