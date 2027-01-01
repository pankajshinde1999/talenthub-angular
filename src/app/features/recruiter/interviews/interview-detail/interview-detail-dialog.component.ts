import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { Interview, RECOMMENDATIONS, Recommendation } from '@shared/models/application.models';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { RatingStarsComponent } from '@shared/components/rating-stars/rating-stars.component';
import { RecruiterApi } from '../../data-access/recruiter.api';
import { ScheduleDialogData, ScheduleInterviewDialogComponent } from '../schedule-interview-dialog/schedule-interview-dialog.component';

/** Closes with `true` when the interview changed (callers also refresh on Esc / backdrop close). */
@Component({
  selector: 'app-interview-detail-dialog',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    IstDatePipe,
    EnumLabelPipe,
    RatingStarsComponent,
  ],
  templateUrl: './interview-detail-dialog.component.html',
  styleUrl: './interview-detail-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InterviewDetailDialogComponent {
  private readonly ref = inject(MatDialogRef<InterviewDetailDialogComponent, boolean>);
  private readonly api = inject(RecruiterApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly iv = signal<Interview>(inject<{ interview: Interview }>(MAT_DIALOG_DATA).interview);
  protected readonly recommendations = RECOMMENDATIONS;
  protected readonly busy = signal(false);
  protected readonly cancelling = signal(false);
  private changed = false;

  protected readonly isInterviewer = computed(() => this.iv().interviewers.some((i) => i.id === this.auth.user()?.id));
  protected readonly started = computed(() => new Date(this.iv().scheduledAt).getTime() <= Date.now());
  protected readonly myFeedback = computed(() => this.iv().feedback?.find((f) => f.interviewer.id === this.auth.user()?.id) ?? null);
  protected readonly canGiveFeedback = computed(() => this.isInterviewer() && this.started() && this.iv().status !== 'CANCELLED');
  protected readonly endsAt = computed(() => new Date(new Date(this.iv().scheduledAt).getTime() + this.iv().durationMinutes * 60_000));

  protected readonly feedbackForm = this.fb.group({
    rating: this.fb.control<number | null>(null, [Validators.required]),
    recommendation: this.fb.control<Recommendation | null>(null, [Validators.required]),
    comments: ['', [Validators.maxLength(3000)]],
  });
  protected readonly cancelReason = this.fb.control('', [Validators.maxLength(300)]);

  constructor() {
    const mine = this.myFeedback();
    if (mine) this.feedbackForm.patchValue({ rating: mine.rating, recommendation: mine.recommendation, comments: mine.comments ?? '' });
  }

  close() {
    this.ref.close(this.changed);
  }

  names() {
    return this.iv().interviewers.map((i) => i.fullName).join(', ');
  }

  setRating(n: number | null) {
    this.feedbackForm.controls.rating.setValue(n);
  }

  submitFeedback() {
    if (this.feedbackForm.invalid || this.busy()) {
      this.feedbackForm.markAllAsTouched();
      return;
    }
    const v = this.feedbackForm.getRawValue();
    this.busy.set(true);
    this.api
      .feedback(this.iv().id, { rating: v.rating!, recommendation: v.recommendation!, ...(v.comments.trim() ? { comments: v.comments.trim() } : {}) })
      .subscribe({
        next: (iv) => {
          this.busy.set(false);
          this.iv.set(iv);
          this.changed = true;
          this.notify.success('Feedback saved');
        },
        error: (err) => {
          this.busy.set(false);
          this.notify.error(apiErrorMessage(err, 'Could not save feedback'));
        },
      });
  }

  reschedule() {
    const iv = this.iv();
    const data: ScheduleDialogData = {
      applicationId: iv.applicationId,
      candidateName: iv.candidate.fullName,
      jobTitle: iv.job.title,
      nextRound: iv.round,
      interview: iv,
    };
    this.dialog
      .open<ScheduleInterviewDialogComponent, ScheduleDialogData, Interview>(ScheduleInterviewDialogComponent, { data, width: '620px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((updated) => {
        if (!updated) return;
        this.iv.set(updated);
        this.changed = true;
        this.notify.success('Interview rescheduled — invites sent');
      });
  }

  confirmCancel() {
    this.busy.set(true);
    this.api.cancelInterview(this.iv().id, this.cancelReason.value.trim() || undefined).subscribe({
      next: () => {
        this.busy.set(false);
        this.cancelling.set(false);
        this.iv.update((i) => ({ ...i, status: 'CANCELLED', canReschedule: false, cancelReason: this.cancelReason.value || null }));
        this.changed = true;
        this.notify.success('Interview cancelled — participants notified');
      },
      error: (err) => {
        this.busy.set(false);
        this.notify.error(apiErrorMessage(err, 'Could not cancel'));
      },
    });
  }

  downloadIcs() {
    this.api.downloadIcs(this.iv().id).subscribe();
  }
}
