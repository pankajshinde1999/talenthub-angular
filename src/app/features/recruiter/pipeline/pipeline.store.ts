import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { apiErrorMessage } from '@core/utils/api-error';
import { Board, BoardCard, STAGES, Stage } from '@shared/models/application.models';
import { RecruiterApi } from '../data-access/recruiter.api';

export const emptyBoard = (): Board => Object.fromEntries(STAGES.map((s) => [s, [] as BoardCard[]])) as Board;

/** Kanban state for one job. Provided by the pipeline page (one instance per board). */
@Injectable()
export class PipelineStore {
  private readonly api = inject(RecruiterApi);
  private readonly notify = inject(NotificationService);

  readonly jobId = signal<string | null>(null);
  readonly board = signal<Board>(emptyBoard());
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly counts = computed(
    () => Object.fromEntries(Object.entries(this.board()).map(([k, v]) => [k, v.length])) as Record<Stage, number>,
  );
  readonly total = computed(() => Object.values(this.board()).reduce((n, list) => n + list.length, 0));

  load(jobId: string) {
    this.jobId.set(jobId);
    this.loading.set(true);
    this.error.set(null);
    this.api
      .board(jobId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (b) => this.board.set({ ...emptyBoard(), ...b }),
        error: () => this.error.set('Could not load the pipeline'),
      });
  }

  reload() {
    const id = this.jobId();
    if (id) this.load(id);
  }

  /**
   * Optimistic move: update the board signal first, call the API, roll back + snackbar on error.
   * The drop position is expressed as neighbours (`beforeId` / `afterId`) so it stays correct while
   * the board is filtered (search / rating filter hide some cards).
   */
  move(cardId: string, from: Stage, to: Stage, beforeId: string | null, afterId: string | null) {
    const snapshot = structuredClone(this.board());
    const next = structuredClone(snapshot);
    const fromList = next[from];
    const idx = fromList.findIndex((c) => c.id === cardId);
    if (idx < 0) return;
    const [card] = fromList.splice(idx, 1);
    card!.stage = to;
    const target = next[to];
    const beforeIdx = beforeId ? target.findIndex((c) => c.id === beforeId) : -1;
    const afterIdx = afterId ? target.findIndex((c) => c.id === afterId) : -1;
    const insertAt = beforeIdx >= 0 ? beforeIdx + 1 : afterIdx >= 0 ? afterIdx : target.length;
    target.splice(insertAt, 0, card!);
    this.board.set(next); // optimistic

    const before = target[insertAt - 1]?.id ?? null;
    const after = target[insertAt + 1]?.id ?? null;
    this.api.move(cardId, { toStage: to, beforeId: before, afterId: after }).subscribe({
      next: (res) =>
        this.board.update((b) => ({
          ...b,
          [res.stage]: b[res.stage].map((c) => (c.id === cardId ? { ...c, stage: res.stage, position: res.position } : c)),
        })),
      error: (err) => {
        this.board.set(snapshot); // rollback
        this.notify.error(`${apiErrorMessage(err, 'Move not allowed')} — board restored`);
      },
    });
  }

  /** Patch one card in place (rating changed in the drawer, etc.). */
  patchCard(cardId: string, patch: Partial<BoardCard>) {
    this.board.update((b) => {
      const out = { ...b };
      for (const s of STAGES) out[s] = b[s].map((c) => (c.id === cardId ? { ...c, ...patch } : c));
      return out;
    });
  }

  find(cardId: string): BoardCard | undefined {
    for (const s of STAGES) {
      const c = this.board()[s].find((x) => x.id === cardId);
      if (c) return c;
    }
    return undefined;
  }
}
