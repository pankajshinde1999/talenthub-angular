import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '@env/environment';
import { ResendVerificationComponent } from '../resend-verification/resend-verification.component';

/** Shown after registration, and when login is blocked by EMAIL_NOT_VERIFIED (?resend=1). */
@Component({
  selector: 'app-check-inbox',
  imports: [RouterLink, MatCardModule, MatButtonModule, MatIconModule, ResendVerificationComponent],
  templateUrl: './check-inbox.component.html',
  styleUrl: './check-inbox.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckInboxComponent {
  readonly email = input<string>();
  readonly resend = input<string>();

  /** Dev-only link to Mailpit; null in production. */
  protected readonly mailpitUrl = environment.mailpitUrl;
  protected readonly fromLogin = computed(() => this.resend() === '1');
}
