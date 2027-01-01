import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '@core/auth/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorCode, apiErrorMessage, applyServerErrors } from '@core/utils/api-error';
import { matchFields, passwordStrength } from '@shared/validators/custom-validators';
import { PasswordStrengthComponent } from '@shared/components/password-strength/password-strength.component';

@Component({
  selector: 'app-reset-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    PasswordStrengthComponent,
  ],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPasswordComponent {
  readonly token = input<string>(); // ?token=...

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly invalidLink = signal(false);

  readonly form = this.fb.group(
    {
      newPassword: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchFields('newPassword', 'confirmPassword') },
  );
  readonly password = toSignal(this.form.controls.newPassword.valueChanges, { initialValue: '' });

  submit() {
    const token = this.token();
    if (!token) {
      this.invalidLink.set(true);
      return;
    }
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.api.resetPassword({ token, newPassword: this.form.getRawValue().newPassword }).subscribe({
      next: () => {
        this.saving.set(false);
        this.notify.success('Password updated. Please sign in with your new password.');
        this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.saving.set(false);
        if (apiErrorCode(err) === 'INVALID_TOKEN') {
          this.invalidLink.set(true);
          return;
        }
        if (!applyServerErrors(this.form, err)) this.error.set(apiErrorMessage(err));
      },
    });
  }
}
