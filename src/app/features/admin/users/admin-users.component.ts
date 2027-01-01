import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { AuthStore } from '@core/auth/auth.store';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { AdminApi } from '../data-access/admin.api';
import { AdminUser } from '../models/admin.models';

@Component({
  selector: 'app-admin-users',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
    TimeAgoPipe,
  ],
  templateUrl: './admin-users.component.html',
  styleUrl: '../admin-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersComponent {
  private readonly api = inject(AdminApi);
  private readonly notify = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);

  protected readonly columns = ['user', 'role', 'company', 'verified', 'lastLogin', 'status', 'actions'];
  protected readonly role = signal<string>('');
  protected readonly active = signal<'' | 'true' | 'false'>('');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });

  protected readonly users = rxResource({
    params: () => ({ role: this.role(), active: this.active(), search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.api.users({
        role: params.role || undefined,
        active: params.active || undefined,
        search: params.search || undefined,
        page: params.page,
        limit: 20,
      }),
  });

  constructor() {
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed()).subscribe((s) => {
      this.page.set(1);
      this.search.set(s.trim());
    });
  }

  setRole(r: string) {
    this.role.set(r);
    this.page.set(1);
  }

  setActiveFilter(a: '' | 'true' | 'false') {
    this.active.set(a);
    this.page.set(1);
  }

  toggle(u: AdminUser) {
    if (u.isActive) {
      const data: ConfirmDialogData = {
        title: `Deactivate ${u.fullName}?`,
        message: 'They will be signed out everywhere and can no longer log in until reactivated.',
        confirmText: 'Deactivate',
        danger: true,
      };
      this.dialog
        .open(ConfirmDialogComponent, { data })
        .afterClosed()
        .pipe(filter(Boolean))
        .subscribe(() => this.apply(u, false));
    } else this.apply(u, true);
  }

  private apply(u: AdminUser, isActive: boolean) {
    this.busyId.set(u.id);
    this.api.setUserActive(u.id, isActive).subscribe({
      next: () => {
        this.busyId.set(null);
        this.notify.success(isActive ? `${u.fullName} reactivated` : `${u.fullName} deactivated`);
        this.users.reload();
      },
      error: (err) => {
        this.busyId.set(null);
        this.notify.error(apiErrorMessage(err));
      },
    });
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }
}
