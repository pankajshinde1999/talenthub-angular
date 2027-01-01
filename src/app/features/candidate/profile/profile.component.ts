import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { provideNativeDateAdapter } from '@angular/material/core';
import { HasUnsavedChanges } from '@core/guards/unsaved-changes.guard';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { FileUploadComponent } from '@shared/components/file-upload/file-upload.component';
import { FileSizePipe } from '@shared/pipes/file-size.pipe';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { indianMobile } from '@shared/validators/custom-validators';
import { RESUME_RULES, dateRange } from '@shared/validators/talent-validators';
import { GeolocationService, haversineKm } from '@shared/services/geolocation.service';
import { CitiesService, City } from '@shared/services/cities.service';
import { ProfileStore } from '../data-access/profile.store';
import { CandidateApi } from '../data-access/candidate.api';
import {
  CandidateProfile,
  Education,
  Experience,
  ProfilePayload,
  SECTION_LABELS,
  SKILL_LEVELS,
  SkillLevel,
} from '../models/candidate.models';

type SkillGroup = FormGroup<{ name: FormControl<string>; level: FormControl<SkillLevel> }>;
type ExperienceGroup = FormGroup<{
  company: FormControl<string>;
  title: FormControl<string>;
  from: FormControl<Date | null>;
  to: FormControl<Date | null>;
  current: FormControl<boolean>;
  description: FormControl<string>;
}>;
type EducationGroup = FormGroup<{
  institution: FormControl<string>;
  degree: FormControl<string>;
  field: FormControl<string>;
  startYear: FormControl<number | null>;
  endYear: FormControl<number | null>;
}>;

/** Local calendar date ↔ "yyyy-mm-dd" (avoids the UTC shift of toISOString). */
const toIso = (d: Date | null) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : null;
const fromIso = (s: string | null) => {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};
const numOrNull = (v: number | string | null) => (v == null || `${v}` === '' ? null : Number(v));

@Component({
  selector: 'app-profile',
  imports: [
    ReactiveFormsModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatAutocompleteModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatCardModule,
    MatTooltipModule,
    PageHeaderComponent,
    FileUploadComponent,
    FileSizePipe,
    IstDatePipe,
    EnumLabelPipe,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent implements OnInit, HasUnsavedChanges {
  protected readonly store = inject(ProfileStore);
  private readonly api = inject(CandidateApi);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly geo = inject(GeolocationService);
  private readonly notify = inject(NotificationService);

  protected readonly levels = SKILL_LEVELS;
  protected readonly sectionLabels = SECTION_LABELS;
  protected readonly resumeRules = RESUME_RULES;
  protected readonly today = new Date();
  protected readonly locating = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    headline: ['', [Validators.maxLength(150)]],
    phone: ['', [indianMobile]],
    city: [''],
    lat: this.fb.control<number | null>(null),
    lng: this.fb.control<number | null>(null),
    skills: this.fb.array<SkillGroup>([]),
    experience: this.fb.array<ExperienceGroup>([]),
    education: this.fb.array<EducationGroup>([]),
    expectedSalary: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(100_000_000)]),
    noticePeriodDays: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(180)]),
    openToWork: [true],
  });

  // skills autocomplete (top skills from open jobs)
  private readonly topSkills = rxResource({ stream: () => this.api.topSkills(40) });
  protected readonly skillQuery = signal('');
  private readonly skillValues = toSignal(this.form.controls.skills.valueChanges, { initialValue: [] });
  protected readonly skillOptions = computed(() => {
    const q = this.skillQuery().trim().toLowerCase();
    const chosen = new Set(this.skillValues().map((s) => s.name));
    return (this.topSkills.value() ?? []).map((s) => s.skill).filter((s) => !chosen.has(s) && (!q || s.includes(q)));
  });

  protected readonly cities = toSignal(inject(CitiesService).all$, { initialValue: [] as City[] });
  private readonly cityQuery = toSignal(this.form.controls.city.valueChanges, { initialValue: '' });
  protected readonly cityOptions = computed(() => {
    const q = (this.cityQuery() ?? '').trim().toLowerCase();
    return this.cities().filter((c) => !q || c.name.toLowerCase().includes(q));
  });

  constructor() {
    // (Re)fill the form when a new server copy arrives (initial load, after save) — but not when only
    // the résumé changed, so unsaved edits survive an upload.
    let filledVersion: string | null = null;
    effect(() => {
      const p = this.store.profile();
      if (p && p.updatedAt !== filledVersion) {
        filledVersion = p.updatedAt;
        this.fill(p);
      }
    });
  }

  ngOnInit() {
    this.store.load();
  }

  hasUnsavedChanges() {
    return this.form.dirty && !this.store.saving();
  }

  // ── skills ───────────────────────────────────────────────────────────────
  get skills() {
    return this.form.controls.skills;
  }

  addSkill(raw: string, input?: HTMLInputElement, level: SkillLevel = 'INTERMEDIATE') {
    const name = raw.trim().toLowerCase();
    if (input) input.value = '';
    this.skillQuery.set('');
    if (!name || name.length > 40 || this.skills.controls.some((c) => c.controls.name.value === name)) return;
    if (this.skills.length >= 50) {
      this.notify.info('You can add up to 50 skills');
      return;
    }
    this.skills.push(this.newSkill(name, level));
    this.form.markAsDirty();
  }

  onSkillSelected(e: MatAutocompleteSelectedEvent, input: HTMLInputElement) {
    this.addSkill(String(e.option.value), input);
  }

  removeSkill(i: number) {
    this.skills.removeAt(i);
    this.form.markAsDirty();
  }

  // ── experience ───────────────────────────────────────────────────────────
  get experience() {
    return this.form.controls.experience;
  }

  addExperience() {
    this.experience.push(this.newExperience());
    this.form.markAsDirty();
  }

  removeExperience(i: number) {
    this.experience.removeAt(i);
    this.form.markAsDirty();
  }

  // ── education ────────────────────────────────────────────────────────────
  get education() {
    return this.form.controls.education;
  }

  addEducation() {
    this.education.push(this.newEducation());
    this.form.markAsDirty();
  }

  removeEducation(i: number) {
    this.education.removeAt(i);
    this.form.markAsDirty();
  }

  // ── location ─────────────────────────────────────────────────────────────
  onCityPicked(name: string) {
    const c = this.cities().find((x) => x.name === name);
    this.form.patchValue({ lat: c?.lat ?? null, lng: c?.lng ?? null });
  }

  useMyLocation() {
    this.locating.set(true);
    this.geo.current().subscribe({
      next: (pos) => {
        this.locating.set(false);
        let best: City | null = null;
        let bestKm = Infinity;
        for (const c of this.cities()) {
          const d = haversineKm(pos, c);
          if (d < bestKm) [best, bestKm] = [c, d];
        }
        const known = best && bestKm < 80;
        this.form.patchValue({ city: known ? best!.name : this.form.controls.city.value, lat: pos.lat, lng: pos.lng });
        this.form.markAsDirty();
        if (!known) this.notify.info('Location saved — please type your city');
      },
      error: () => {
        this.locating.set(false);
        this.notify.error('Location permission denied — please pick your city');
      },
    });
  }

  // ── save ─────────────────────────────────────────────────────────────────
  save() {
    if (this.form.invalid || this.store.saving()) {
      this.form.markAllAsTouched();
      this.notify.error('Please fix the highlighted fields');
      return;
    }
    this.formError.set(null);
    this.store.save(this.toPayload()).subscribe({
      error: (err) => {
        if (!applyServerErrors(this.form, err)) this.formError.set(apiErrorMessage(err, 'Could not save your profile'));
      },
    });
  }

  discard() {
    const p = this.store.profile();
    if (p) this.fill(p);
  }

  // ── mapping ──────────────────────────────────────────────────────────────
  private fill(p: CandidateProfile) {
    this.skills.clear({ emitEvent: false });
    this.experience.clear({ emitEvent: false });
    this.education.clear({ emitEvent: false });
    p.skills.forEach((s) => this.skills.push(this.newSkill(s.name, s.level), { emitEvent: false }));
    p.experience.forEach((e) => this.experience.push(this.newExperience(e), { emitEvent: false }));
    p.education.forEach((e) => this.education.push(this.newEducation(e), { emitEvent: false }));
    this.form.patchValue({
      headline: p.headline ?? '',
      phone: p.phone ?? '',
      city: p.location?.city ?? '',
      lat: p.location?.lat ?? null,
      lng: p.location?.lng ?? null,
      expectedSalary: p.expectedSalary,
      noticePeriodDays: p.noticePeriodDays,
      openToWork: p.openToWork,
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private toPayload(): ProfilePayload {
    const v = this.form.getRawValue();
    const city = v.city.trim();
    return {
      headline: v.headline.trim() || null,
      phone: v.phone.trim() || null,
      location: city ? { city, ...(v.lat != null && v.lng != null ? { lat: v.lat, lng: v.lng } : {}) } : null,
      skills: v.skills.map((s) => ({ name: s.name, level: s.level })),
      experience: v.experience.map((e) => ({
        company: e.company.trim(),
        title: e.title.trim(),
        from: toIso(e.from)!,
        to: e.current ? null : toIso(e.to),
        current: e.current,
        description: e.description.trim() || null,
      })),
      education: v.education.map((e) => ({
        institution: e.institution.trim(),
        degree: e.degree.trim(),
        field: e.field.trim() || null,
        startYear: Number(e.startYear),
        endYear: numOrNull(e.endYear),
      })),
      expectedSalary: numOrNull(v.expectedSalary),
      noticePeriodDays: numOrNull(v.noticePeriodDays),
      openToWork: v.openToWork,
    };
  }

  private newSkill(name: string, level: SkillLevel): SkillGroup {
    return this.fb.group({ name: [name, [Validators.required]], level: [level] });
  }

  private newExperience(e?: Experience): ExperienceGroup {
    const g = this.fb.group(
      {
        company: [e?.company ?? '', [Validators.required, Validators.maxLength(120)]],
        title: [e?.title ?? '', [Validators.required, Validators.maxLength(120)]],
        from: this.fb.control<Date | null>(fromIso(e?.from ?? null), [Validators.required]),
        to: this.fb.control<Date | null>(fromIso(e?.to ?? null)),
        current: [e?.current ?? false],
        description: [e?.description ?? '', [Validators.maxLength(1000)]],
      },
      { validators: [dateRange('from', 'to')] },
    );
    // "current" disables "to"; otherwise "to" is required.
    g.controls.current.valueChanges
      .pipe(startWith(g.controls.current.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((cur) => {
        if (cur) {
          g.controls.to.setValue(null, { emitEvent: false });
          g.controls.to.disable({ emitEvent: false });
          g.controls.to.clearValidators();
        } else {
          g.controls.to.enable({ emitEvent: false });
          g.controls.to.setValidators([Validators.required]);
        }
        g.controls.to.updateValueAndValidity({ emitEvent: false });
        g.updateValueAndValidity({ emitEvent: false });
      });
    return g;
  }

  private newEducation(e?: Education): EducationGroup {
    const year = new Date().getFullYear();
    return this.fb.group({
      institution: [e?.institution ?? '', [Validators.required, Validators.maxLength(150)]],
      degree: [e?.degree ?? '', [Validators.required, Validators.maxLength(100)]],
      field: [e?.field ?? '', [Validators.maxLength(100)]],
      startYear: this.fb.control<number | null>(e?.startYear ?? null, [
        Validators.required,
        Validators.min(1950),
        Validators.max(year + 1),
      ]),
      endYear: this.fb.control<number | null>(e?.endYear ?? null, [Validators.min(1950), Validators.max(year + 6)]),
    });
  }
}
