import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, filter, finalize } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';
import { HasUnsavedChanges } from '@core/guards/unsaved-changes.guard';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { RichTextComponent } from '@shared/components/rich-text/rich-text.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { EMPLOYMENT_TYPES, EmploymentType, WORK_MODES, WorkMode } from '@shared/models/job.models';
import { CitiesService, City } from '@shared/services/cities.service';
import { experienceRange, salaryRange } from '@shared/validators/talent-validators';
import { RecruiterApi } from '../data-access/recruiter.api';
import { JobAction, JobPayload, RecruiterJob } from '../models/recruiter.models';

const toIso = (d: Date | null) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : null;
const fromIso = (s: string | null) => {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};

/** Fields that can only change while the job is DRAFT or PAUSED (mirrors the backend rule). */
const CORE = ['title', 'description', 'employmentType', 'workMode', 'city', 'experience', 'salary'] as const;

@Component({
  selector: 'app-job-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatChipsModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatProgressBarModule,
    PageHeaderComponent,
    RichTextComponent,
    EnumLabelPipe,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './job-editor.component.html',
  styleUrl: './job-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobEditorComponent implements OnInit, HasUnsavedChanges {
  /** route param :id — undefined on /recruiter/jobs/new */
  readonly id = input<string>();

  private readonly api = inject(RecruiterApi);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  protected readonly workModes = WORK_MODES;
  protected readonly types = EMPLOYMENT_TYPES;
  protected readonly tomorrow = new Date(Date.now() + 86_400_000);

  protected readonly job = signal<RecruiterJob | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly isNew = computed(() => !this.id());
  protected readonly status = computed(() => this.job()?.status ?? 'DRAFT');
  protected readonly coreLocked = computed(() => this.status() === 'OPEN' || this.status() === 'CLOSED');
  protected readonly allLocked = computed(() => this.status() === 'CLOSED');

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.minLength(50), Validators.maxLength(20000)]],
    skills: this.fb.control<string[]>([], [Validators.required]),
    employmentType: ['FULL_TIME' as EmploymentType, [Validators.required]],
    workMode: ['HYBRID' as WorkMode, [Validators.required]],
    city: ['', [Validators.required]],
    experience: this.fb.group(
      {
        min: this.fb.control<number | null>(0, [Validators.required, Validators.min(0), Validators.max(40)]),
        max: this.fb.control<number | null>(3, [Validators.required, Validators.min(0), Validators.max(50)]),
      },
      { validators: [experienceRange()] },
    ),
    salary: this.fb.group(
      {
        enabled: [true],
        min: this.fb.control<number | null>(null, [Validators.min(0)]),
        max: this.fb.control<number | null>(null, [Validators.min(0)]),
        isDisclosed: [true],
      },
      { validators: [salaryRange()] },
    ),
    openings: this.fb.control<number | null>(1, [Validators.required, Validators.min(1), Validators.max(500)]),
    applicationDeadline: this.fb.control<Date | null>(null),
  });

  // skills input with suggestions
  private readonly topSkills = rxResource({ stream: () => this.api.topSkills(40) });
  protected readonly skillQuery = signal('');
  private readonly skillValue = toSignal(this.form.controls.skills.valueChanges, { initialValue: [] as string[] });
  protected readonly skillOptions = computed(() => {
    const q = this.skillQuery().trim().toLowerCase();
    const chosen = new Set(this.skillValue());
    return (this.topSkills.value() ?? []).map((s) => s.skill).filter((s) => !chosen.has(s) && (!q || s.includes(q)));
  });

  // city select (static list with coordinates → no maps API needed)
  protected readonly cities = toSignal(inject(CitiesService).all$, { initialValue: [] as City[] });
  private readonly cityQuery = toSignal(this.form.controls.city.valueChanges, { initialValue: '' });
  protected readonly cityOptions = computed(() => {
    const q = (this.cityQuery() ?? '').trim().toLowerCase();
    return this.cities().filter((c) => !q || c.name.toLowerCase().includes(q));
  });
  protected readonly descriptionValue = toSignal(this.form.controls.description.valueChanges, { initialValue: '' });

  ngOnInit() {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    this.api
      .job(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (j) => this.fill(j),
        error: () => this.error.set('Job not found'),
      });
  }

  hasUnsavedChanges() {
    return this.form.dirty && !this.saving();
  }

  // ── skills ───────────────────────────────────────────────────────────────
  addSkill(raw: string, el?: HTMLInputElement) {
    const skill = raw.trim().toLowerCase();
    if (el) el.value = '';
    this.skillQuery.set('');
    const current = this.form.controls.skills.value;
    if (!skill || skill.length > 40 || current.includes(skill)) return;
    if (current.length >= 20) {
      this.notify.info('Up to 20 skills');
      return;
    }
    this.form.controls.skills.setValue([...current, skill]);
    this.form.controls.skills.markAsDirty();
  }

  onSkillSelected(e: MatAutocompleteSelectedEvent, el: HTMLInputElement) {
    this.addSkill(String(e.option.value), el);
  }

  removeSkill(skill: string) {
    this.form.controls.skills.setValue(this.form.controls.skills.value.filter((s) => s !== skill));
    this.form.controls.skills.markAsDirty();
  }

  // ── save / lifecycle ─────────────────────────────────────────────────────
  save(then?: JobAction) {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      this.notify.error('Please fix the highlighted fields');
      return;
    }
    const city = this.cities().find((c) => c.name.toLowerCase() === this.form.controls.city.value.trim().toLowerCase());
    if (!city) {
      this.form.controls.city.setErrors({ unknownCity: true });
      this.form.controls.city.markAsTouched();
      return;
    }
    const payload = this.toPayload(city);
    const current = this.job();
    this.saving.set(true);
    this.error.set(null);

    const req$: Observable<RecruiterJob> = current
      ? this.api.updateJob(current.id, this.coreLocked() ? { openings: payload.openings, applicationDeadline: payload.applicationDeadline ?? null } : payload)
      : this.api.createJob({
          ...payload,
          // create accepts "absent", not null, for optional fields
          salary: payload.salary ?? undefined,
          applicationDeadline: payload.applicationDeadline ?? undefined,
        });

    req$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (saved) => {
        this.fill(saved);
        if (then) this.runAction(then);
        else this.notify.success(current ? 'Changes saved' : 'Draft created');
        if (!current) this.router.navigate(['/recruiter/jobs', saved.id, 'edit'], { replaceUrl: true });
      },
      error: (err) => {
        if (!applyServerErrors(this.form, err)) this.error.set(apiErrorMessage(err, 'Could not save the job'));
      },
    });
  }

  /** Publish/Pause/Close/Duplicate. Unsaved edits are saved first when allowed. */
  act(action: JobAction) {
    if (action === 'close') {
      const data: ConfirmDialogData = {
        title: 'Close this job?',
        message: 'It will stop accepting applications. Closed jobs cannot be reopened.',
        confirmText: 'Close job',
        danger: true,
      };
      this.dialog
        .open(ConfirmDialogComponent, { data })
        .afterClosed()
        .pipe(filter(Boolean))
        .subscribe(() => this.runAction('close'));
      return;
    }
    if (this.form.dirty && !this.allLocked() && action !== 'duplicate') this.save(action);
    else this.runAction(action);
  }

  private runAction(action: JobAction) {
    const j = this.job();
    if (!j) return;
    this.saving.set(true);
    this.api
      .action(j.id, action)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (res) => {
          if (action === 'duplicate') {
            this.notify.success('Copy created as a draft');
            this.router.navigate(['/recruiter/jobs', res.id, 'edit']);
            return;
          }
          this.fill(res);
          this.notify.success({ publish: 'Job published', pause: 'Job paused', close: 'Job closed' }[action]);
        },
        error: (err) => this.notify.error(apiErrorMessage(err, 'Action failed')),
      });
  }

  // ── mapping ──────────────────────────────────────────────────────────────
  private toPayload(city: City): JobPayload {
    const v = this.form.getRawValue();
    const s = v.salary;
    const hasSalary = s.enabled && s.min != null && s.max != null && `${s.min}` !== '' && `${s.max}` !== '';
    return {
      title: v.title.trim(),
      description: v.description.trim(),
      skills: v.skills,
      employmentType: v.employmentType,
      workMode: v.workMode,
      experience: { min: Number(v.experience.min), max: Number(v.experience.max) },
      salary: hasSalary ? { min: Number(s.min), max: Number(s.max), isDisclosed: s.isDisclosed } : null,
      location: { city: city.name, state: city.state, lat: city.lat, lng: city.lng },
      openings: Number(v.openings),
      applicationDeadline: toIso(v.applicationDeadline),
    };
  }

  private fill(j: RecruiterJob) {
    this.job.set(j);
    this.form.reset({
      title: j.title,
      description: j.description ?? '',
      skills: j.skills,
      employmentType: j.employmentType,
      workMode: j.workMode,
      city: j.location.city,
      experience: { min: j.experience.min, max: j.experience.max },
      salary: {
        enabled: !!j.salary,
        min: j.salary?.min ?? null,
        max: j.salary?.max ?? null,
        isDisclosed: j.salary?.isDisclosed ?? true,
      },
      openings: j.openings,
      applicationDeadline: fromIso(j.applicationDeadline),
    });
    // lock what the backend would reject
    for (const key of CORE) {
      const c = this.form.get(key)!;
      if (this.coreLocked()) c.disable({ emitEvent: false });
      else c.enable({ emitEvent: false });
    }
    if (this.coreLocked()) this.form.controls.skills.disable({ emitEvent: false });
    else this.form.controls.skills.enable({ emitEvent: false });
    for (const key of ['openings', 'applicationDeadline'] as const) {
      if (this.allLocked()) this.form.controls[key].disable({ emitEvent: false });
      else this.form.controls[key].enable({ emitEvent: false });
    }
  }
}
