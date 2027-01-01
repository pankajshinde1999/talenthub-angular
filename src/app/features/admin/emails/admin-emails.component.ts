import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { AdminApi } from '../data-access/admin.api';
import { AdminEmail, EmailStatus } from '../models/admin.models';
import { EMAIL_STATUS_TONES } from '../models/tones';

/** Outbox monitor: FAILED emails first, with Retry (FAILED → PENDING, fresh attempt budget). */
@Component({
  selector: 'app-admin-emails',
  imports: [
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
    TimeAgoPipe,
  ],
  templateUrl: './admin-emails.component.html',
  styleUrl: '../admin-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminEmailsComponent {
  private readonly api = inject(AdminApi);
  private readonly notify = inject(NotificationService);

  protected readonly tones = EMAIL_STATUS_TONES;
  protected readonly columns = ['to', 'template', 'status', 'attempts', 'created', 'actions'];
  protected readonly status = signal<EmailStatus | ''>('FAILED');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });

  protected readonly emails = rxResource({
    params: () => ({ status: this.status(), search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.api.emails({ status: params.status || undefined, search: params.search || undefined, page: params.page, limit: 25 }),
  });

  constructor() {
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed()).subscribe((s) => {
      this.page.set(1);
      this.search.set(s.trim());
    });
  }

  setStatus(s: EmailStatus | '') {
    this.status.set(s);
    this.page.set(1);
  }

  retry(e: AdminEmail) {
    this.busyId.set(e.id);
    this.api.retryEmail(e.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.notify.success(`Queued again for ${e.to}`);
        this.emails.reload();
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
