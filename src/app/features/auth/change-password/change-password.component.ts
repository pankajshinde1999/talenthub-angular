import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '@core/auth/auth.service';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorCode, apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { matchFields, passwordStrength } from '@shared/validators/custom-validators';
import { PasswordStrengthComponent } from '@shared/components/password-strength/password-strength.component';

@Component({
  selector: 'app-change-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    PasswordStrengthComponent,
  ],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthService);
  private readonly notify = inject(NotificationService);
  protected readonly auth = inject(AuthStore);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchFields('newPassword', 'confirmPassword') },
  );
  readonly password = toSignal(this.form.controls.newPassword.valueChanges, { initialValue: '' });

  submit(formDir: FormGroupDirective) {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.api.changePassword({ currentPassword, newPassword }).subscribe({
      next: (res) => {
        this.saving.set(false);
        formDir.resetForm();
        this.notify.success(res.message);
      },
      error: (err) => {
        this.saving.set(false);
        if (apiErrorCode(err) === 'UNAUTHORIZED') {
          this.form.controls.currentPassword.setErrors({ server: apiErrorMessage(err) });
          return;
        }
        if (!applyServerErrors(this.form, err)) this.error.set(apiErrorMessage(err));
      },
    });
  }
}
