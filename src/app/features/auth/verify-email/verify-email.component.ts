import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/auth/auth.service';
import { AuthStore } from '@core/auth/auth.store';
import { ResendVerificationComponent } from '../resend-verification/resend-verification.component';

/** Landing page of the email link: /verify-email?token=RAW → POST /auth/verify-email. */
@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, MatCardModule, MatProgressSpinnerModule, MatButtonModule, MatIconModule, ResendVerificationComponent],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyEmailComponent implements OnInit {
  readonly token = input<string>(); // ?token=... via withComponentInputBinding()

  private readonly api = inject(AuthService);
  protected readonly auth = inject(AuthStore);
  readonly state = signal<'loading' | 'ok' | 'expired'>('loading');

  ngOnInit() {
    const t = this.token();
    if (!t) {
      this.state.set('expired');
      return;
    }
    this.api.verifyEmail(t).subscribe({
      next: () => {
        this.state.set('ok');
        this.auth.patchUser({ emailVerified: true }); // if already signed in in this tab
      },
      error: () => this.state.set('expired'),
    });
  }
}
