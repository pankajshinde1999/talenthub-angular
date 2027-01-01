import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { JOB_STATUS_TONES } from '../models/tones';
import { AdminApi } from '../data-access/admin.api';
import { AdminJob } from '../models/admin.models';

/** Moderation: every job on the platform; an admin can close any non-closed job (with a reason). */
@Component({
  selector: 'app-admin-jobs',
  imports: [
    RouterLink,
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
  ],
  templateUrl: './admin-jobs.component.html',
  styleUrl: '../admin-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminJobsComponent {
  private readonly api = inject(AdminApi);
  private readonly notify = inject(NotificationService);

  protected readonly tones = JOB_STATUS_TONES;
  protected readonly columns = ['job', 'company', 'status', 'applicants', 'created', 'actions'];
  protected readonly status = signal('');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly closingId = signal<string | null>(null);
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });
  protected readonly reasonCtrl = new FormControl('', { nonNullable: true });

  protected readonly jobs = rxResource({
    params: () => ({ status: this.status(), search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.api.jobs({ status: params.status || undefined, search: params.search || undefined, page: params.page, limit: 20 }),
  });

  constructor() {
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed()).subscribe((s) => {
      this.page.set(1);
      this.search.set(s.trim());
    });
  }

  setStatus(s: string) {
    this.status.set(s);
    this.page.set(1);
  }

  startClose(j: AdminJob) {
    this.reasonCtrl.setValue('');
    this.closingId.set(j.id);
  }

  confirmClose(j: AdminJob) {
    this.api.closeJob(j.id, this.reasonCtrl.value.trim() || undefined).subscribe({
      next: () => {
        this.closingId.set(null);
        this.notify.success(`"${j.title}" closed — the recruiter was notified`);
        this.jobs.reload();
      },
      error: (err) => this.notify.error(apiErrorMessage(err)),
    });
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }
}
