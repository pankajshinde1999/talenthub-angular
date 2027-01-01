import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatIconModule } from '@angular/material/icon';
import { provideNativeDateAdapter } from '@angular/material/core';
import { apiErrorCode, apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { Interview, InterviewMode } from '@shared/models/application.models';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { RecruiterApi, SchedulePayload } from '../../data-access/recruiter.api';

export interface ScheduleDialogData {
  applicationId: string;
  candidateName: string;
  jobTitle?: string;
  nextRound: number;
  /** When set, the dialog reschedules this interview instead of creating one. */
  interview?: Interview;
}

const MAX_DAYS = 60;
const IST_OFFSET = '+05:30';

/** "yyyy-mm-dd" of a local calendar Date. */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** IST calendar date + "HH:mm" → absolute instant. */
export const istToDate = (date: Date, time: string) => new Date(`${ymd(date)}T${time}:00${IST_OFFSET}`);

/** Absolute instant → { date (local Date at IST calendar day), time "HH:mm" } for the form. */
function toIstParts(iso: string) {
  const ist = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  const [d, t] = ist.toISOString().split('T') as [string, string];
  const [y, m, day] = d.split('-').map(Number);
  return { date: new Date(y!, m! - 1, day!), time: t.slice(0, 5) };
}

/** 08:00 … 20:00 in 15-minute steps. */
const TIME_SLOTS = Array.from({ length: (20 - 8) * 4 + 1 }, (_, i) => {
  const mins = 8 * 60 + i * 15;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
});

@Component({
  selector: 'app-schedule-interview-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDatepickerModule,
    MatIconModule,
    EnumLabelPipe,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './schedule-interview-dialog.component.html',
  styleUrl: './schedule-interview-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleInterviewDialogComponent {
  protected readonly data = inject<ScheduleDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ScheduleInterviewDialogComponent, Interview>);
  private readonly api = inject(RecruiterApi);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly isReschedule = !!this.data.interview;
  protected readonly modes: InterviewMode[] = ['ONLINE', 'ONSITE', 'PHONE'];
  protected readonly durations = [15, 30, 45, 60, 90, 120, 180];
  protected readonly slots = TIME_SLOTS;
  protected readonly minDate = new Date(new Date().setHours(0, 0, 0, 0));
  protected readonly maxDate = new Date(Date.now() + MAX_DAYS * 86_400_000);

  protected readonly recruiters = rxResource({ stream: () => this.api.recruiters() });
  protected readonly saving = signal(false);
  /** Server 409 (conflict) / 422 message shown inline. */
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = this.fb.group(
    {
      round: [this.data.interview?.round ?? this.data.nextRound, [Validators.required, Validators.min(1), Validators.max(10)]],
      mode: [(this.data.interview?.mode ?? 'ONLINE') as InterviewMode, [Validators.required]],
      date: this.fb.control<Date | null>(null, [Validators.required]),
      time: ['11:00', [Validators.required]],
      durationMinutes: [this.data.interview?.durationMinutes ?? 45, [Validators.required]],
      interviewerIds: this.fb.control<string[]>(this.data.interview?.interviewers.map((i) => i.id) ?? [], [Validators.required]),
      meetingLink: [this.data.interview?.meetingLink ?? '', [Validators.pattern(/^https?:\/\/.+/)]],
      location: [this.data.interview?.location ?? '', [Validators.maxLength(200)]],
    },
    { validators: [(g) => this.windowValidator(g), (g) => this.modeValidator(g)] },
  );

  private readonly mode = toSignal(this.form.controls.mode.valueChanges.pipe(startWith(this.form.controls.mode.value)), {
    requireSync: true,
  });
  protected readonly needsLink = computed(() => this.mode() === 'ONLINE');
  protected readonly needsLocation = computed(() => this.mode() === 'ONSITE');

  constructor() {
    if (this.data.interview) {
      const parts = toIstParts(this.data.interview.scheduledAt);
      this.form.patchValue({ date: parts.date, time: parts.time });
      this.form.controls.round.disable();
    }
    // pre-select "me" as interviewer for new interviews
    if (!this.data.interview) {
      this.api.recruiters().subscribe((list) => {
        const me = list.find((r) => r.isMe);
        if (me && !this.form.controls.interviewerIds.value.length) this.form.controls.interviewerIds.setValue([me.id]);
      });
    }
  }

  /** BR-08 mirrored client-side: in the future, at most 60 days ahead. */
  private windowValidator(g: AbstractControl): ValidationErrors | null {
    const date = g.get('date')?.value as Date | null;
    const time = g.get('time')?.value as string;
    if (!date || !time) return null;
    const start = istToDate(date, time).getTime();
    if (start <= Date.now()) return { past: true };
    if (start > Date.now() + MAX_DAYS * 86_400_000) return { tooFar: true };
    return null;
  }

  private modeValidator(g: AbstractControl): ValidationErrors | null {
    const mode = g.get('mode')?.value as InterviewMode;
    if (mode === 'ONLINE' && !String(g.get('meetingLink')?.value ?? '').trim()) return { linkRequired: true };
    if (mode === 'ONSITE' && !String(g.get('location')?.value ?? '').trim()) return { locationRequired: true };
    return null;
  }

  submit() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload: SchedulePayload = {
      round: Number(v.round),
      mode: v.mode,
      scheduledAt: istToDate(v.date!, v.time).toISOString(), // sent as UTC ISO
      durationMinutes: Number(v.durationMinutes),
      interviewerIds: v.interviewerIds,
      ...(v.mode === 'ONLINE' && v.meetingLink.trim() ? { meetingLink: v.meetingLink.trim() } : {}),
      ...(v.mode === 'ONSITE' && v.location.trim() ? { location: v.location.trim() } : {}),
    };
    this.saving.set(true);
    this.serverError.set(null);
    const { round: _round, ...rest } = payload;
    const req$ = this.data.interview ? this.api.reschedule(this.data.interview.id, rest) : this.api.schedule(this.data.applicationId, payload);
    req$.subscribe({
      next: (iv) => this.ref.close(iv),
      error: (err) => {
        this.saving.set(false);
        if (apiErrorCode(err) === 'VALIDATION_ERROR' && applyServerErrors(this.form, err)) return;
        this.serverError.set(apiErrorMessage(err, 'Could not schedule the interview'));
      },
    });
  }
}
