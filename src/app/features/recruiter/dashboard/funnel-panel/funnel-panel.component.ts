import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { BarChartComponent, BarDatum } from '@shared/components/bar-chart/bar-chart.component';
import { enumLabel } from '@shared/pipes/enum-label.pipe';
import { RecruiterApi } from '../../data-access/recruiter.api';

const FLOW = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];

/** Funnel + time-to-hire. Loaded with @defer (on viewport) from the dashboard. */
@Component({
  selector: 'app-funnel-panel',
  imports: [MatFormFieldModule, MatSelectModule, MatCardModule, BarChartComponent],
  templateUrl: './funnel-panel.component.html',
  styleUrl: './funnel-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FunnelPanelComponent {
  private readonly api = inject(RecruiterApi);

  protected readonly jobId = signal<string>('');
  protected readonly jobs = rxResource({ stream: () => this.api.jobs({ limit: 100 }).pipe(map((r) => r.items.filter((j) => j.status !== 'DRAFT'))) });
  protected readonly funnel = rxResource({ params: () => this.jobId(), stream: ({ params }) => this.api.funnel(params || undefined) });
  protected readonly tth = rxResource({ stream: () => this.api.timeToHire() });

  /** "Reached" counts per stage, with conversion from APPLIED as the tooltip note. */
  protected readonly bars = computed<BarDatum[]>(() => {
    const f = this.funnel.value();
    if (!f) return [];
    return FLOW.map((s) => ({ label: enumLabel(s), value: f.reached[s] ?? 0, note: `${f.conversion[s] ?? 0}% of applicants` }));
  });
  protected readonly rejected = computed(() => this.funnel.value()?.current['REJECTED'] ?? 0);
  protected readonly withdrawn = computed(() => this.funnel.value()?.current['WITHDRAWN'] ?? 0);
}
