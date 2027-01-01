import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, forkJoin, tap } from 'rxjs';
import { NotificationService } from '@core/services/notification.service';
import { CandidateApi } from './candidate.api';
import { CandidateProfile, Completeness, ProfilePayload } from '../models/candidate.models';

interface State {
  profile: CandidateProfile | null;
  completeness: Completeness | null;
  loading: boolean;
  saving: boolean;
  uploadProgress: number | null;
  error: string | null;
}

const initial: State = { profile: null, completeness: null, loading: false, saving: false, uploadProgress: null, error: null };

/** Provided on the candidate routes (not root). */
@Injectable()
export class ProfileStore {
  private readonly api = inject(CandidateApi);
  private readonly notify = inject(NotificationService);
  private readonly state = signal<State>(initial);

  readonly profile = computed(() => this.state().profile);
  readonly completeness = computed(() => this.state().completeness);
  readonly loading = computed(() => this.state().loading);
  readonly saving = computed(() => this.state().saving);
  readonly uploadProgress = computed(() => this.state().uploadProgress);
  readonly error = computed(() => this.state().error);

  load() {
    this.patch({ loading: true, error: null });
    forkJoin({ profile: this.api.profile(), completeness: this.api.completeness() })
      .pipe(finalize(() => this.patch({ loading: false })))
      .subscribe({
        next: (r) => this.patch(r),
        error: () => this.patch({ error: 'Could not load your profile' }),
      });
  }

  /** Returns the request so the page can react (reset the form, map field errors). */
  save(payload: ProfilePayload): Observable<CandidateProfile> {
    this.patch({ saving: true });
    return this.api.saveProfile(payload).pipe(
      tap((profile) => {
        this.patch({ profile });
        this.notify.success('Profile saved');
        this.refreshCompleteness();
      }),
      finalize(() => this.patch({ saving: false })),
    );
  }

  uploadResume(file: File) {
    this.patch({ uploadProgress: 0 });
    this.api
      .uploadResume(file)
      .pipe(finalize(() => this.patch({ uploadProgress: null })))
      .subscribe({
        next: (e) => {
          if (e.kind === 'progress') this.patch({ uploadProgress: e.percent });
          else {
            const p = this.profile();
            this.patch({ profile: p ? { ...p, resume: e.data.resume } : p, completeness: e.data.completeness });
            this.notify.success('Résumé uploaded');
          }
        },
      });
  }

  downloadResume() {
    this.api.downloadResume(this.profile()?.resume?.originalName).subscribe();
  }

  refreshCompleteness() {
    this.api.completeness().subscribe((completeness) => this.patch({ completeness }));
  }

  private patch(p: Partial<State>) {
    this.state.update((s) => ({ ...s, ...p }));
  }
}
