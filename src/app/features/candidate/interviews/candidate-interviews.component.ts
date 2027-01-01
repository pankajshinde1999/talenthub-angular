import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { Interview } from '@shared/models/application.models';
import { CandidateApi } from '../data-access/candidate.api';

@Component({
  selector: 'app-candidate-interviews',
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
    TimeAgoPipe,
  ],
  templateUrl: './candidate-interviews.component.html',
  styleUrl: './candidate-interviews.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CandidateInterviewsComponent {
  private readonly api = inject(CandidateApi);
  protected readonly interviews = rxResource({ stream: () => this.api.interviews() });

  protected readonly upcoming = computed(() =>
    (this.interviews.value() ?? [])
      .filter((i) => i.status === 'SCHEDULED' && new Date(i.scheduledAt).getTime() + i.durationMinutes * 60_000 > Date.now())
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
  );
  protected readonly past = computed(() => {
    const up = new Set(this.upcoming().map((i) => i.id));
    return (this.interviews.value() ?? []).filter((i) => !up.has(i.id));
  });

  addToCalendar(i: Interview) {
    this.api.downloadIcs(i.id).subscribe();
  }

  names(i: Interview) {
    return i.interviewers.map((x) => x.fullName).join(', ');
  }

  endsAt(i: Interview) {
    return new Date(new Date(i.scheduledAt).getTime() + i.durationMinutes * 60_000);
  }
}
