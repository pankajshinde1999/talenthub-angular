import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DashboardShellComponent } from '../dashboard-shell/dashboard-shell.component';
import { RECRUITER_NAV } from '../nav-items';

@Component({
  selector: 'app-recruiter-shell',
  imports: [DashboardShellComponent],
  templateUrl: './recruiter-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecruiterShellComponent {
  protected readonly nav = RECRUITER_NAV;
}
