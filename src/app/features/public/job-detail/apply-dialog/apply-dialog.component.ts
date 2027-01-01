import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { apiErrorMessage } from '@core/utils/api-error';
import { FileSizePipe } from '@shared/pipes/file-size.pipe';
import { IstDatePipe } from '@shared/pipes/ist-date.pipe';
import { PublicJobsApi } from '../../data-access/public-jobs.api';

export interface ApplyDialogData {
  jobId: string;
  title: string;
  companyName: string;
}

export const COVER_LETTER_MAX = 3000;

/** Shows which résumé will be used (snapshot) and collects an optional cover letter. Closes with the appliedAt date. */
@Component({
  selector: 'app-apply-dialog',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressBarModule,
    FileSizePipe,
    IstDatePipe,
  ],
  templateUrl: './apply-dialog.component.html',
  styleUrl: './apply-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplyDialogComponent {
  protected readonly data = inject<ApplyDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ApplyDialogComponent, string>);
  private readonly api = inject(PublicJobsApi);

  protected readonly max = COVER_LETTER_MAX;
  protected readonly resume = rxResource({ stream: () => this.api.myResume() });
  protected readonly coverLetter = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(COVER_LETTER_MAX)] });
  protected readonly length = toSignal(this.coverLetter.valueChanges, { initialValue: '' });
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  submit() {
    if (this.coverLetter.invalid || this.sending() || !this.resume.value()) return;
    this.sending.set(true);
    this.error.set(null);
    this.api.apply(this.data.jobId, this.coverLetter.value.trim() || undefined).subscribe({
      next: (res) => this.ref.close(res.appliedAt),
      error: (err) => {
        this.sending.set(false);
        this.error.set(apiErrorMessage(err, 'Could not submit your application'));
      },
    });
  }
}
