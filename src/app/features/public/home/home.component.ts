import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '@core/auth/auth.store';
import { JobCardComponent } from '@shared/components/job-card/job-card.component';
import { SavedJobsService } from '@shared/services/saved-jobs.service';
import { PublicJobsApi } from '../data-access/public-jobs.api';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    JobCardComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedJobsService);
  private readonly api = inject(PublicJobsApi);
  private readonly router = inject(Router);

  protected readonly searchForm = inject(NonNullableFormBuilder).group({ q: [''] });

  protected readonly latest = rxResource({
    stream: () => this.api.search({ page: 1, limit: 6 }).pipe(map((r) => r.data)),
  });
  protected readonly topSkills = rxResource({ stream: () => this.api.topSkills(12) });

  protected readonly features = [
    { icon: 'travel_explore', title: 'Search near you', text: 'Keyword, skills and "near me" search across companies.' },
    { icon: 'description', title: 'One-click apply', text: 'Build your profile once, upload your résumé and apply in seconds.' },
    { icon: 'view_kanban', title: 'Hiring pipeline', text: 'Recruiters move applicants through a drag-and-drop Kanban board.' },
    { icon: 'event_available', title: 'Interviews', text: 'Conflict-free scheduling with calendar invites for everyone.' },
  ];

  search() {
    const q = this.searchForm.getRawValue().q.trim();
    this.router.navigate(['/jobs'], { queryParams: q ? { q } : {} });
  }
}
