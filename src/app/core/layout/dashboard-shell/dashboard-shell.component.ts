import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthStore } from '@core/auth/auth.store';
import { AuthService } from '@core/auth/auth.service';
import { LoadingService } from '@core/services/loading.service';
import { NotificationService } from '@core/services/notification.service';
import { NavItem } from '../nav-items';
import { UserMenuComponent } from '../user-menu/user-menu.component';
import { NotificationBellComponent } from '@core/notifications/notification-bell/notification-bell.component';

/** Shared layout for the candidate, recruiter and admin areas: toolbar + responsive sidenav. */
@Component({
  selector: 'app-dashboard-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
    UserMenuComponent,
    NotificationBellComponent,
  ],
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardShellComponent {
  readonly navItems = input.required<NavItem[]>();
  readonly areaLabel = input.required<string>();

  protected readonly auth = inject(AuthStore);
  protected readonly loading = inject(LoadingService);
  private readonly authApi = inject(AuthService);
  private readonly notify = inject(NotificationService);

  protected readonly isHandset = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 959px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );
  protected readonly mode = computed(() => (this.isHandset() ? 'over' : 'side'));
  private readonly desktopOpen = signal(true);
  private readonly mobileOpen = signal(false);
  protected readonly opened = computed(() => (this.isHandset() ? this.mobileOpen() : this.desktopOpen()));
  protected readonly resending = signal(false);

  toggle() {
    if (this.isHandset()) this.mobileOpen.update((v) => !v);
    else this.desktopOpen.update((v) => !v);
  }

  /** Keeps the signal in sync when the overlay sidenav is closed by backdrop click / Esc. */
  onClosed() {
    this.mobileOpen.set(false);
  }

  onNavigate() {
    if (this.isHandset()) this.mobileOpen.set(false);
  }

  resendVerification() {
    const email = this.auth.user()?.email;
    if (!email) return;
    this.resending.set(true);
    this.authApi.resendVerification(email).subscribe({
      next: () => {
        this.resending.set(false);
        this.notify.success('Verification email sent. Check your inbox.');
      },
      error: () => this.resending.set(false),
    });
  }
}
