import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '@core/auth/auth.service';
import { CompanySize, RegisterResponse } from '@core/auth/auth.models';
import { apiErrorCode, apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { CitiesService } from '@shared/services/cities.service';
import { indianMobile, matchFields, passwordStrength } from '@shared/validators/custom-validators';
import { PasswordStrengthComponent } from '@shared/components/password-strength/password-strength.component';

type Tab = 'candidate' | 'recruiter';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatButtonModule,
    PasswordStrengthComponent,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  /** ?as=recruiter preselects the recruiter tab */
  readonly as = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);

  readonly sizes: CompanySize[] = ['1-10', '11-50', '51-200', '201-1000', '1000+'];
  readonly industries = [
    'Software',
    'IT Services',
    'Financial Services',
    'E-commerce',
    'Healthcare',
    'Education',
    'Manufacturing',
    'Logistics',
    'Consulting',
    'Other',
  ];

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly selectedIndex = computed(() => (this.as() === 'recruiter' ? 1 : 0));
  private readonly activeTab = signal<Tab | null>(null);
  readonly tab = computed<Tab>(() => this.activeTab() ?? (this.selectedIndex() === 1 ? 'recruiter' : 'candidate'));

  readonly candidate = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [indianMobile]],
      password: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  readonly recruiter = this.fb.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', [Validators.required]],
      company: this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
        website: ['', [Validators.pattern(/^https?:\/\/.+\..+/)]],
        industry: ['', [Validators.required]],
        size: ['' as CompanySize | '', [Validators.required]],
        city: ['', [Validators.required, Validators.minLength(2)]],
      }),
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  private readonly cities = toSignal(inject(CitiesService).all$, { initialValue: [] });
  private readonly cityQuery = toSignal(this.recruiter.controls.company.controls.city.valueChanges, {
    initialValue: '',
  });
  readonly cityOptions = computed(() => {
    const q = this.cityQuery().trim().toLowerCase();
    return this.cities().filter((c) => !q || c.name.toLowerCase().includes(q));
  });

  readonly candidatePassword = toSignal(this.candidate.controls.password.valueChanges, { initialValue: '' });
  readonly recruiterPassword = toSignal(this.recruiter.controls.password.valueChanges, { initialValue: '' });

  onTabChange(index: number) {
    this.activeTab.set(index === 1 ? 'recruiter' : 'candidate');
    this.error.set(null);
  }

  submit() {
    const form = this.tab() === 'candidate' ? this.candidate : this.recruiter;
    if (form.invalid || this.saving()) {
      form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    let request$: Observable<RegisterResponse>;
    if (this.tab() === 'candidate') {
      const v = this.candidate.getRawValue();
      request$ = this.api.registerCandidate({
        fullName: v.fullName.trim(),
        email: v.email.trim(),
        password: v.password,
        ...(v.phone ? { phone: v.phone } : {}),
      });
    } else {
      const v = this.recruiter.getRawValue();
      request$ = this.api.registerRecruiter({
        fullName: v.fullName.trim(),
        email: v.email.trim(),
        password: v.password,
        company: {
          name: v.company.name.trim(),
          industry: v.company.industry,
          size: v.company.size as CompanySize,
          city: v.company.city.trim(),
          ...(v.company.website ? { website: v.company.website.trim() } : {}),
        },
      });
    }

    request$.subscribe({
      next: (res) => {
        this.saving.set(false);
        this.router.navigate(['/check-inbox'], { queryParams: { email: res.email } });
      },
      error: (err) => {
        this.saving.set(false);
        if (apiErrorCode(err) === 'CONFLICT') {
          form.controls.email.setErrors({ server: 'This email is already registered' });
          form.controls.email.markAsTouched();
          return;
        }
        if (!applyServerErrors(form, err)) this.error.set(apiErrorMessage(err, 'Registration failed.'));
      },
    });
  }
}
