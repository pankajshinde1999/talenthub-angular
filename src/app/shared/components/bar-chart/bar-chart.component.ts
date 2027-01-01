import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface BarDatum {
  label: string;
  value: number;
  /** optional secondary line in the tooltip, e.g. "42% of applicants" */
  note?: string;
}

/**
 * Single-series bar chart (no chart library):
 * one hue (theme primary) → no legend; thin bars with a 4px rounded data end anchored to the baseline,
 * 2px surface gap, recessive grid; hover/focus tooltip on every bar (hit area = full row/column);
 * a "Table" toggle renders the same data as an accessible table.
 */
@Component({
  selector: 'app-bar-chart',
  templateUrl: './bar-chart.component.html',
  styleUrl: './bar-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChartComponent {
  readonly data = input.required<BarDatum[]>();
  readonly title = input.required<string>();
  /** horizontal = ranked categories (labels on the left); vertical = time series */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly unit = input('');
  /** vertical charts: show every n-th x label to avoid collisions */
  readonly labelEvery = input(1);
  /** horizontal charts: print the value at the bar end (selective direct labels) */
  readonly showValues = input(true);

  protected readonly hovered = signal<number | null>(null);
  protected readonly asTable = signal(false);

  protected readonly max = computed(() => Math.max(1, ...this.data().map((d) => d.value)));
  /** a "nice" top value for the axis (1, 2, 5 × 10^n) */
  protected readonly niceMax = computed(() => {
    const m = this.max();
    const pow = 10 ** Math.floor(Math.log10(m));
    const n = m / pow;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
  });
  protected readonly ticks = computed(() => {
    const top = this.niceMax();
    return [0, top / 2, top].map((t) => (Number.isInteger(t) ? t : Math.round(t * 10) / 10));
  });
  protected readonly total = computed(() => this.data().reduce((a, d) => a + d.value, 0));

  pct(v: number) {
    return (v / this.niceMax()) * 100;
  }

  fmt(v: number) {
    return `${v.toLocaleString('en-IN')}${this.unit() ? ' ' + this.unit() : ''}`;
  }
}
