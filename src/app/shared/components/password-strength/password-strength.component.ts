import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { passwordScore } from '@shared/validators/custom-validators';

const LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

/** Visual strength meter shown under password fields. */
@Component({
  selector: 'app-password-strength',
  templateUrl: './password-strength.component.html',
  styleUrl: './password-strength.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordStrengthComponent {
  readonly value = input<string>('');
  protected readonly score = computed(() => passwordScore(this.value() ?? ''));
  protected readonly label = computed(() => LABELS[this.score()] ?? '');
  protected readonly bars = [1, 2, 3, 4];
}
