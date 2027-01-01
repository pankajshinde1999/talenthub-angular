import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DashboardShellComponent } from '../dashboard-shell/dashboard-shell.component';
import { CANDIDATE_NAV } from '../nav-items';

@Component({
  selector: 'app-candidate-shell',
  imports: [DashboardShellComponent],
  templateUrl: './candidate-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CandidateShellComponent {
  protected readonly nav = CANDIDATE_NAV;
}
