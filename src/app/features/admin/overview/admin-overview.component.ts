import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { BarChartComponent, BarDatum } from '@shared/components/bar-chart/bar-chart.component';
import { enumLabel } from '@shared/pipes/enum-label.pipe';
import { AdminApi } from '../data-access/admin.api';

const dayLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

@Component({
  selector: 'app-admin-overview',
  imports: [RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule, PageHeaderComponent, EmptyStateComponent, BarChartComponent],
  templateUrl: './admin-overview.component.html',
  styleUrl: './admin-overview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOverviewComponent {
  private readonly api = inject(AdminApi);
  protected readonly overview = rxResource({ stream: () => this.api.overview() });

  protected readonly perDay = computed<BarDatum[]>(() =>
    (this.overview.value()?.applicationsPerDay ?? []).map((d) => ({ label: dayLabel.format(new Date(`${d.day}T00:00:00Z`)), value: d.count })),
  );
  protected readonly jobsByStatus = computed<BarDatum[]>(() =>
    Object.entries(this.overview.value()?.jobsByStatus ?? {}).map(([k, v]) => ({ label: enumLabel(k), value: v })),
  );
  protected readonly skills = computed<BarDatum[]>(() =>
    (this.overview.value()?.topSkills ?? []).map((s) => ({ label: s.skill, value: s.jobs, note: 'open jobs' })),
  );
  protected readonly stages = computed<BarDatum[]>(() =>
    Object.entries(this.overview.value()?.applicationsByStage ?? {}).map(([k, v]) => ({ label: enumLabel(k), value: v })),
  );
  protected readonly totalUsers = computed(() => Object.values(this.overview.value()?.usersByRole ?? {}).reduce((a, b) => a + b, 0));
}
