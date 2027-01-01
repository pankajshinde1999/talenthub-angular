import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { AuthStore } from '@core/auth/auth.store';
import { Interview } from '@shared/models/application.models';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { RecruiterApi } from '../../data-access/recruiter.api';
import { WeekCalendarComponent, istWeekStart } from '../week-calendar/week-calendar.component';
import { InterviewDetailDialogComponent } from '../interview-detail/interview-detail-dialog.component';

/** Company interview calendar (week view). Click an interview → details, feedback, reschedule, cancel. */
@Component({
  selector: 'app-interviews-page',
  imports: [MatProgressBarModule, MatButtonModule, MatSlideToggleModule, PageHeaderComponent, WeekCalendarComponent],
  template: `
    <app-page-header title="Interview calendar" subtitle="All interviews of your company this week." >
      <mat-slide-toggle [checked]="onlyMine()" (change)="onlyMine.set($event.checked)">Only my interviews</mat-slide-toggle>
    </app-page-header>
    @if (interviews.isLoading()) {
      <mat-progress-bar mode="indeterminate" />
    }
    @if (interviews.error()) {
      <div class="form-error" role="alert">Could not load interviews <button mat-button (click)="interviews.reload()">Retry</button></div>
    }
    <app-week-calendar [interviews]="visible()" [(weekStart)]="weekStart" (selectInterview)="open($event)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InterviewsPageComponent {
  private readonly api = inject(RecruiterApi);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthStore);

  protected readonly weekStart = signal<Date>(istWeekStart());
  protected readonly onlyMine = signal(false);
  protected readonly interviews = rxResource({
    params: () => this.weekStart(),
    stream: ({ params }) => this.api.calendar(params, new Date(params.getTime() + 7 * 86_400_000)),
  });
  protected readonly visible = computed(() => {
    const list = this.interviews.value() ?? [];
    const me = this.auth.user()?.id;
    return this.onlyMine() ? list.filter((i) => i.interviewers.some((x) => x.id === me)) : list;
  });

  open(iv: Interview) {
    this.dialog
      .open(InterviewDetailDialogComponent, { data: { interview: iv }, width: '640px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe(() => this.interviews.reload());
  }
}
