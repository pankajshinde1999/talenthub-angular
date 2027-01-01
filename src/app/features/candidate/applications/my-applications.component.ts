import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { CompanyLogoComponent } from '@shared/components/company-logo/company-logo.component';
import { StageStepperComponent } from '@shared/components/stage-stepper/stage-stepper.component';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { TimeAgoPipe } from '@shared/pipes/time-ago.pipe';
import { MyApplication, Stage } from '@shared/models/application.models';
import { CandidateApi } from '../data-access/candidate.api';

@Component({
  selector: 'app-my-applications',
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatPaginatorModule,
    PageHeaderComponent,
    EmptyStateComponent,
    CompanyLogoComponent,
    StageStepperComponent,
    IstDatePipe,
    EnumLabelPipe,
    TimeAgoPipe,
  ],
  templateUrl: './my-applications.component.html',
  styleUrl: './my-applications.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyApplicationsComponent {
  private readonly api = inject(CandidateApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly apps = rxResource({ params: () => this.page(), stream: ({ params }) => this.api.applications(params, 10) });

  reached(a: MyApplication): Stage[] {
    return a.history.map((h) => h.stage);
  }

  withdraw(a: MyApplication) {
    const data: ConfirmDialogData = {
      title: 'Withdraw application?',
      message: `Your application for "${a.job.title}" at ${a.company.name} will be withdrawn and any scheduled interviews cancelled. This cannot be undone.`,
      confirmText: 'Withdraw',
      danger: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.busyId.set(a.id);
          return this.api.withdraw(a.id);
        }),
      )
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.notify.success('Application withdrawn');
          this.apps.reload();
        },
        error: (err) => {
          this.busyId.set(null);
          this.notify.error(apiErrorMessage(err, 'Could not withdraw'));
        },
      });
  }

  onPage(e: PageEvent) {
    this.page.set(e.pageIndex + 1);
  }
}
