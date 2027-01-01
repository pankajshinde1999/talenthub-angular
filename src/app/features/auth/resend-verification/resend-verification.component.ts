import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '@core/auth/auth.service';
import { apiErrorMessage } from '@core/utils/api-error';

/** Small form: "send me a new verification link". Used by verify-email (expired) and check-inbox. */
@Component({
  selector: 'app-resend-verification',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './resend-verification.component.html',
  styleUrl: './resend-verification.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResendVerificationComponent {
  readonly email = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthService);

  readonly sending = signal(false);
  readonly sent = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });

  constructor() {
    effect(() => {
      const e = this.email();
      if (e) this.form.controls.email.setValue(e);
    });
  }

  submit() {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.api.resendVerification(this.form.getRawValue().email).subscribe({
      next: () => {
        this.sending.set(false);
        this.sent.set(true);
      },
      error: (err) => {
        this.sending.set(false);
        this.error.set(apiErrorMessage(err, 'Could not send the email. Please try again later.'));
      },
    });
  }
}
