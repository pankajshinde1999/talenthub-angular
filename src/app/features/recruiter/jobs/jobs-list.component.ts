import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { JobStatus } from '@shared/models/job.models';
import { RecruiterApi } from '../data-access/recruiter.api';
import { JobAction, RecruiterJob } from '../models/recruiter.models';

const STATUS_TABS: (JobStatus | 'ALL')[] = ['ALL', 'OPEN', 'DRAFT', 'PAUSED', 'CLOSED'];

@Component({
  selector: 'app-jobs-list',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    PageHeaderComponent,
    EmptyStateComponent,
    IstDatePipe,
    EnumLabelPipe,
  ],
  templateUrl: './jobs-list.component.html',
  styleUrl: './jobs-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobsListComponent {
  private readonly api = inject(RecruiterApi);
  private readonly notify = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly tabs = STATUS_TABS;
  protected readonly columns = ['title', 'status', 'applicants', 'views', 'published', 'deadline', 'actions'];

  protected readonly status = signal<JobStatus | 'ALL'>('ALL');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });

  protected readonly jobs = rxResource({
    params: () => ({ status: this.status(), search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.api.jobs({
        status: params.status === 'ALL' ? undefined : params.status,
        search: params.search || undefined,
        page: params.page,
        limit: 20,
      }),
  });

  constructor() {
    this.searchCtrl.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((s) => {
        this.page.set(1);
        this.search.set(s.trim());
      });
  }

  count(tab: JobStatus | 'ALL') {
    const counts = this.jobs.value()?.meta?.counts;
    if (!counts) return null;
    return tab === 'ALL' ? Object.values(counts).reduce((a, b) => a + (b ?? 0), 0) : (counts[tab] ?? 0);
  }

  selectTab(tab: JobStatus | 'ALL') {
    this.status.set(tab);
    this.page.set(1);
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }

  run(job: RecruiterJob, action: JobAction) {
    if (action === 'close') {
      const data: ConfirmDialogData = {
        title: 'Close this job?',
        message: `"${job.title}" will stop accepting applications. Closed jobs cannot be reopened.`,
        confirmText: 'Close job',
        danger: true,
      };
      this.dialog
        .open(ConfirmDialogComponent, { data })
        .afterClosed()
        .pipe(filter(Boolean))
        .subscribe(() => this.execute(job, action));
      return;
    }
    this.execute(job, action);
  }

  private execute(job: RecruiterJob, action: JobAction) {
    this.busyId.set(job.id);
    this.api.action(job.id, action).subscribe({
      next: (res) => {
        this.busyId.set(null);
        const labels: Record<JobAction, string> = {
          publish: 'Job published',
          pause: 'Job paused',
          close: 'Job closed',
          duplicate: 'Copy created as a draft',
        };
        this.notify.success(labels[action]);
        if (action === 'duplicate') this.router.navigate(['/recruiter/jobs', res.id, 'edit']);
        else this.jobs.reload();
      },
      error: (err) => {
        this.busyId.set(null);
        this.notify.error(apiErrorMessage(err, 'Action failed'));
      },
    });
  }
}
