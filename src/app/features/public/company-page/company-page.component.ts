import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { tap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CompanyLogoComponent } from '@shared/components/company-logo/company-logo.component';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { RichTextComponent } from '@shared/components/rich-text/rich-text.component';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { PublicJobsApi } from '../data-access/public-jobs.api';

@Component({
  selector: 'app-company-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    CompanyLogoComponent,
    JobCardComponent,
    EmptyStateComponent,
    RichTextComponent,
  ],
  templateUrl: './company-page.component.html',
  styleUrl: './company-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyPageComponent {
  readonly slug = input.required<string>();
  private readonly api = inject(PublicJobsApi);
  private readonly title = inject(Title);
  protected readonly saved = inject(SavedJobsService);

  protected readonly company = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.company(params).pipe(tap((c) => this.title.setTitle(`${c.name} · TalentHub`))),
  });
}
