import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FLOW, Stage } from '@shared/models/application.models';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';

/**
 * Horizontal mini-stepper APPLIED → … → HIRED.
 * REJECTED / WITHDRAWN show where the application stopped (red / grey) — text included, not colour only.
 */
@Component({
  selector: 'app-stage-stepper',
  imports: [MatIconModule, EnumLabelPipe],
  templateUrl: './stage-stepper.component.html',
  styleUrl: './stage-stepper.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StageStepperComponent {
  readonly stage = input.required<Stage>();
  /** Stages actually reached (from history) — used to know where a rejected/withdrawn application stopped. */
  readonly reached = input<Stage[]>([]);

  protected readonly flow = FLOW;
  protected readonly ended = computed(() => this.stage() === 'REJECTED' || this.stage() === 'WITHDRAWN');
  /** Index of the last flow stage reached. */
  protected readonly currentIndex = computed(() => {
    if (!this.ended()) return FLOW.indexOf(this.stage());
    const reached = this.reached().filter((s) => FLOW.includes(s));
    return reached.length ? Math.max(...reached.map((s) => FLOW.indexOf(s))) : 0;
  });

  state(i: number): 'done' | 'current' | 'todo' | 'stopped' {
    const cur = this.currentIndex();
    if (this.ended()) return i < cur ? 'done' : i === cur ? 'stopped' : 'todo';
    if (this.stage() === 'HIRED') return 'done';
    return i < cur ? 'done' : i === cur ? 'current' : 'todo';
  }
}
