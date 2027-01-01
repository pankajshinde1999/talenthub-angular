import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DashboardShellComponent } from '../dashboard-shell/dashboard-shell.component';
import { ADMIN_NAV } from '../nav-items';

@Component({
  selector: 'app-admin-shell',
  imports: [DashboardShellComponent],
  templateUrl: './admin-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShellComponent {
  protected readonly nav = ADMIN_NAV;
}
