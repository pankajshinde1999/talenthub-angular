import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/auth/auth.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { environment } from '@env/environment';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(AuthService);

  protected readonly mailpitUrl = environment.mailpitUrl;
  readonly sending = signal(false);
  readonly sentTo = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });

  submit() {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    const { email } = this.form.getRawValue();
    this.sending.set(true);
    this.error.set(null);
    this.api.forgotPassword(email).subscribe({
      next: () => {
        this.sending.set(false);
        this.sentTo.set(email); // the API always answers 200 — no user enumeration
      },
      error: (err) => {
        this.sending.set(false);
        this.error.set(apiErrorMessage(err));
      },
    });
  }
}
