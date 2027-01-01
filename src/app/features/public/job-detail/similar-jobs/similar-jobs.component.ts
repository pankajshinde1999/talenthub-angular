import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { PublicJobsApi } from '../../data-access/public-jobs.api';

/** Loaded lazily via @defer (on viewport) from the job detail page. */
@Component({
  selector: 'app-similar-jobs',
  imports: [JobCardComponent],
  templateUrl: './similar-jobs.component.html',
  styleUrl: './similar-jobs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimilarJobsComponent {
  readonly slug = input.required<string>();
  private readonly api = inject(PublicJobsApi);
  protected readonly saved = inject(SavedJobsService);
  protected readonly jobs = rxResource({ params: () => this.slug(), stream: ({ params }) => this.api.similar(params) });
}
