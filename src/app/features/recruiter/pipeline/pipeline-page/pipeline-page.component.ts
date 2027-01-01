import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkDrag, CdkDragDrop, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { debounceTime, filter, map } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { BoardCard, Stage } from '@shared/models/application.models';
import { canMove } from '@shared/utils/pipeline-rules';
import { EnumLabelPipe } from '@shared/pipes/enum-label.pipe';
import { ConfirmDialogComponent, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { RecruiterApi } from '../../data-access/recruiter.api';
import { PipelineStore } from '../pipeline.store';
import { ApplicantCardComponent } from '../applicant-card/applicant-card.component';
import { ApplicantChange, ApplicantDetailComponent } from '../applicant-detail/applicant-detail.component';

const COLUMNS: Stage[] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'];

@Component({
  selector: 'app-pipeline-page',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPlaceholder,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    EnumLabelPipe,
    ApplicantCardComponent,
    ApplicantDetailComponent,
  ],
  providers: [PipelineStore],
  templateUrl: './pipeline-page.component.html',
  styleUrl: './pipeline-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PipelinePageComponent implements OnInit {
  /** route param :id (job id) */
  readonly id = input.required<string>();

  protected readonly store = inject(PipelineStore);
  private readonly api = inject(RecruiterApi);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotificationService);

  protected readonly columns = COLUMNS;
  protected readonly job = rxResource({ params: () => this.id(), stream: ({ params }) => this.api.job(params) });

  // toolbar
  protected readonly searchCtrl = new FormControl('', { nonNullable: true });
  private readonly search = toSignal(this.searchCtrl.valueChanges.pipe(debounceTime(200)), { initialValue: '' });
  protected readonly minRating = signal(0);
  protected readonly selectMode = signal(false);
  protected readonly selected = signal<Set<string>>(new Set());
  protected readonly showWithdrawn = signal(false);

  // drawer
  protected readonly openId = signal<string | null>(null);
  protected readonly isMobile = toSignal(
    inject(BreakpointObserver).observe('(max-width: 899px)').pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly filtering = computed(() => !!this.search().trim() || this.minRating() > 0);
  /** Board as displayed (search + rating filter). Drops are translated back via neighbour ids. */
  protected readonly view = computed(() => {
    const q = this.search().trim().toLowerCase();
    const min = this.minRating();
    const b = this.store.board();
    const keep = (c: BoardCard) =>
      (!q || c.candidate.fullName.toLowerCase().includes(q) || (c.profile.headline ?? '').toLowerCase().includes(q)) &&
      (!min || (c.rating ?? 0) >= min);
    return Object.fromEntries(Object.entries(b).map(([s, list]) => [s, list.filter(keep)])) as Record<Stage, BoardCard[]>;
  });

  ngOnInit() {
    this.store.load(this.id());
  }

  /** cdkDropListEnterPredicate — mirrors backend pipeline rules for instant feedback while dragging. */
  canEnter = (target: Stage) => (drag: CdkDrag<BoardCard>) => canMove(drag.data.stage, target);

  onDrop(e: CdkDragDrop<BoardCard[]>) {
    const card = e.item.data as BoardCard;
    const from = e.previousContainer.id as Stage;
    const to = e.container.id as Stage;
    if (e.previousContainer === e.container && e.previousIndex === e.currentIndex) return;
    // neighbours in the *visible* target list (without the dragged card)
    const visible = e.container.data.filter((c) => c.id !== card.id);
    const beforeId = visible[e.currentIndex - 1]?.id ?? null;
    const afterId = visible[e.currentIndex]?.id ?? null;
    this.store.move(card.id, from, to, beforeId, afterId);
  }

  open(card: BoardCard) {
    if (this.selectMode()) {
      this.toggleSelect(card.id, !this.selected().has(card.id));
      return;
    }
    this.openId.set(card.id);
  }

  onApplicantChange(c: ApplicantChange) {
    if (c.reload) this.store.reload();
    else if (c.rating !== undefined) this.store.patchCard(c.id, { rating: c.rating });
  }

  // bulk select
  toggleSelectMode(on: boolean) {
    this.selectMode.set(on);
    if (!on) this.selected.set(new Set());
  }

  toggleSelect(id: string, on: boolean) {
    this.selected.update((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  bulkReject() {
    const ids = [...this.selected()];
    if (!ids.length) return;
    const data: ConfirmDialogData = {
      title: `Reject ${ids.length} candidate${ids.length > 1 ? 's' : ''}?`,
      message: 'Each candidate is notified by email; scheduled interviews are cancelled. Hired, rejected or withdrawn applications are skipped.',
      confirmText: 'Reject all',
      danger: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() =>
        this.api.bulkReject(this.id(), ids).subscribe({
          next: (r) => {
            this.notify.success(`${r.rejected} rejected${r.skipped ? `, ${r.skipped} skipped` : ''}`);
            this.toggleSelectMode(false);
            this.store.reload();
          },
          error: (err) => this.notify.error(apiErrorMessage(err, 'Bulk reject failed')),
        }),
      );
  }
}
