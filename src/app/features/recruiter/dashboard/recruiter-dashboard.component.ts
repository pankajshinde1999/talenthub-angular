import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '@core/auth/auth.store';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { RecruiterApi } from '../data-access/recruiter.api';
import { FunnelPanelComponent } from './funnel-panel/funnel-panel.component';

/** Recruiter home: open jobs, new applicants, today's interviews, busiest jobs, funnel (deferred). */
@Component({
  selector: 'app-recruiter-dashboard',
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
    FunnelPanelComponent,
  ],
  templateUrl: './recruiter-dashboard.component.html',
  styleUrl: './recruiter-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecruiterDashboardComponent {
  private readonly api = inject(RecruiterApi);
  protected readonly auth = inject(AuthStore);
  protected readonly summary = rxResource({ stream: () => this.api.summary() });
  protected readonly firstName = computed(() => this.auth.user()?.fullName.split(' ')[0] ?? '');
}
