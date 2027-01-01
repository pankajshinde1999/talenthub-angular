import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { HasUnsavedChanges } from '@core/guards/unsaved-changes.guard';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { CompanyLogoComponent } from '@shared/components/company-logo/company-logo.component';
import { FileUploadComponent } from '@shared/components/file-upload/file-upload.component';
import { COMPANY_SIZES, Company, CompanySize } from '@shared/models/job.models';
import { CitiesService, City } from '@shared/services/cities.service';
import { LOGO_RULES } from '@shared/validators/talent-validators';
import { RecruiterApi } from '../data-access/recruiter.api';
import { INDUSTRIES } from '../models/recruiter.models';

@Component({
  selector: 'app-company-profile',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeaderComponent,
    CompanyLogoComponent,
    FileUploadComponent,
  ],
  templateUrl: './company-profile.component.html',
  styleUrl: './company-profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyProfileComponent implements OnInit, HasUnsavedChanges {
  private readonly api = inject(RecruiterApi);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly notify = inject(NotificationService);

  protected readonly sizes = COMPANY_SIZES;
  protected readonly industries = INDUSTRIES;
  protected readonly logoRules = LOGO_RULES;

  protected readonly company = signal<Company | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly logoProgress = signal<number | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    website: ['', [Validators.pattern(/^https?:\/\/.+\..+/)]],
    industry: ['', [Validators.required]],
    size: ['' as CompanySize | '', [Validators.required]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    description: ['', [Validators.maxLength(5000)]],
  });

  private readonly cities = toSignal(inject(CitiesService).all$, { initialValue: [] as City[] });
  private readonly cityQuery = toSignal(this.form.controls.city.valueChanges, { initialValue: '' });
  protected readonly cityOptions = computed(() => {
    const q = (this.cityQuery() ?? '').trim().toLowerCase();
    return this.cities().filter((c) => !q || c.name.toLowerCase().includes(q));
  });
  protected readonly descriptionLength = toSignal(this.form.controls.description.valueChanges, { initialValue: '' });

  ngOnInit() {
    this.load();
  }

  hasUnsavedChanges() {
    return this.form.dirty && !this.saving();
  }

  load() {
    this.loading.set(true);
    this.api
      .company()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (c) => this.fill(c),
        error: () => this.error.set('Could not load your company'),
      });
  }

  save() {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.api
      .updateCompany({
        name: v.name.trim(),
        website: v.website.trim() || null,
        industry: v.industry,
        size: v.size as CompanySize,
        city: v.city.trim(),
        description: v.description.trim() || null,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (c) => {
          this.fill(c);
          this.notify.success('Company profile saved');
        },
        error: (err) => {
          if (!applyServerErrors(this.form, err)) this.error.set(apiErrorMessage(err, 'Could not save'));
        },
      });
  }

  uploadLogo(file: File) {
    this.logoProgress.set(0);
    this.api
      .uploadLogo(file)
      .pipe(finalize(() => this.logoProgress.set(null)))
      .subscribe((e) => {
        if (e.kind === 'progress') this.logoProgress.set(e.percent);
        else {
          this.company.update((c) => (c ? { ...c, logoUrl: e.data.logoUrl } : c));
          this.notify.success('Logo updated');
        }
      });
  }

  private fill(c: Company) {
    this.company.set(c);
    this.form.reset({
      name: c.name,
      website: c.website ?? '',
      industry: c.industry,
      size: c.size,
      city: c.city ?? '',
      description: c.description ?? '',
    });
  }
}
