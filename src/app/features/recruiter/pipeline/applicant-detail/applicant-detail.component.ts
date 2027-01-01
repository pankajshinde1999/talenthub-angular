import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { ApplicantDetail, Interview, Stage } from '@shared/models/application.models';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { SalaryRangePipe } from '@shared/pipes/salary-range.pipe';
import { RecruiterApi } from '../../data-access/recruiter.api';
import { ScheduleDialogData, ScheduleInterviewDialogComponent } from '../../interviews/schedule-interview-dialog/schedule-interview-dialog.component';
import { InterviewDetailDialogComponent } from '../../interviews/interview-detail/interview-detail-dialog.component';

export interface ApplicantChange {
  id: string;
  stage?: Stage;
  rating?: number | null;
  /** board needs a full reload (interview scheduled → auto-move, etc.) */
  reload?: boolean;
}

@Component({
  selector: 'app-applicant-detail',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    RatingStarsComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
    TimeAgoPipe,
    SalaryRangePipe,
  ],
  templateUrl: './applicant-detail.component.html',
  styleUrl: './applicant-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicantDetailComponent {
  /** Application id — set by the pipeline drawer, or by the router on /recruiter/applications/:id */
  readonly id = input.required<string>();
  /** true inside the Kanban drawer (shows a close button instead of "back to pipeline") */
  readonly embedded = input(false);
  readonly changed = output<ApplicantChange>();
  readonly closed = output<void>();

  private readonly api = inject(RecruiterApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  protected readonly detail = rxResource({ params: () => this.id(), stream: ({ params }) => this.api.applicant(params) });
  protected readonly busy = signal(false);
  protected readonly noteCtrl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)] });

  protected readonly canSchedule = computed(() => ['SCREENING', 'INTERVIEW', 'OFFER'].includes(this.detail.value()?.stage ?? ''));
  protected readonly nextRound = computed(() => {
    const rounds = (this.detail.value()?.interviews ?? []).map((i) => i.round);
    return rounds.length ? Math.min(10, Math.max(...rounds) + 1) : 1;
  });

  // ── actions ──────────────────────────────────────────────────────────────

  moveTo(stage: Stage) {
    const d = this.detail.value();
    if (!d) return;
    if (stage === 'REJECTED') {
      const data: ConfirmDialogData = {
        title: `Reject ${d.candidate.fullName}?`,
        message: 'The candidate will be notified by email and any scheduled interviews will be cancelled.',
        confirmText: 'Reject',
        danger: true,
      };
      this.dialog
        .open(ConfirmDialogComponent, { data })
        .afterClosed()
        .pipe(filter(Boolean))
        .subscribe(() => this.doMove(d, stage));
      return;
    }
    this.doMove(d, stage);
  }

  private doMove(d: ApplicantDetail, stage: Stage) {
    this.busy.set(true);
    this.api.move(d.id, { toStage: stage, beforeId: null, afterId: null }).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.notify.success(`Moved to ${stage.toLowerCase()}`);
        this.changed.emit({ id: d.id, stage: res.stage, reload: true });
        this.detail.reload();
      },
      error: (err) => {
        this.busy.set(false);
        this.notify.error(apiErrorMessage(err, 'Move not allowed'));
      },
    });
  }

  rate(rating: number | null) {
    const d = this.detail.value();
    if (!d) return;
    this.detail.update((cur) => (cur ? { ...cur, rating } : cur)); // optimistic
    this.api.rate(d.id, rating).subscribe({
      next: () => this.changed.emit({ id: d.id, rating }),
      error: () => {
        this.detail.update((cur) => (cur ? { ...cur, rating: d.rating } : cur));
        this.notify.error('Could not save the rating');
      },
    });
  }

  addNote() {
    const d = this.detail.value();
    const text = this.noteCtrl.value.trim();
    if (!d || !text || this.busy()) return;
    this.busy.set(true);
    this.api.addNote(d.id, text).subscribe({
      next: (note) => {
        this.busy.set(false);
        this.noteCtrl.reset('');
        this.detail.update((cur) => (cur ? { ...cur, notes: [note, ...cur.notes] } : cur));
      },
      error: (err) => {
        this.busy.set(false);
        this.notify.error(apiErrorMessage(err, 'Could not add the note'));
      },
    });
  }

  downloadResume() {
    const d = this.detail.value();
    if (d) this.api.downloadResume(d.id, d.resume.originalName).subscribe();
  }

  schedule() {
    const d = this.detail.value();
    if (!d) return;
    const data: ScheduleDialogData = {
      applicationId: d.id,
      candidateName: d.candidate.fullName,
      jobTitle: d.job?.title,
      nextRound: this.nextRound(),
    };
    this.dialog
      .open<ScheduleInterviewDialogComponent, ScheduleDialogData, Interview>(ScheduleInterviewDialogComponent, {
        data,
        width: '620px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.notify.success('Interview scheduled — invites sent');
        this.detail.reload();
        this.changed.emit({ id: d.id, reload: true });
      });
  }

  openInterview(iv: Interview) {
    this.dialog
      .open(InterviewDetailDialogComponent, { data: { interview: iv }, width: '640px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe(() => {
        this.detail.reload();
        this.changed.emit({ id: iv.applicationId, reload: true });
      });
  }
}
