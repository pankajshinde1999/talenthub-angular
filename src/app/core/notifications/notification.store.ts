import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, combineLatest, distinctUntilChanged, finalize, fromEvent, map, merge, startWith, switchMap, timer } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { AppNotification } from '@shared/models/application.models';
import { NotificationApi } from './notification.api';

const POLL_MS = 30_000;

/**
 * Unread badge with smart polling: every 30 s while signed in AND the tab is visible.
 * Polling stops when the tab is hidden and resumes (immediately) when it becomes visible again.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly api = inject(NotificationApi);
  private readonly auth = inject(AuthStore);
  private readonly refresh$ = new Subject<void>();

  readonly unread = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly loading = signal(false);

  constructor() {
    const visible$ = fromEvent(document, 'visibilitychange').pipe(
      startWith(null),
      map(() => document.visibilityState === 'visible'),
      distinctUntilChanged(),
    );

    combineLatest([toObservable(this.auth.isAuthenticated), visible$])
      .pipe(
        switchMap(([authed, visible]) => {
          if (!authed) this.reset();
          return authed && visible ? merge(timer(0, POLL_MS), this.refresh$) : EMPTY;
        }),
        switchMap(() => this.api.unreadCount().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(),
      )
      .subscribe((n) => this.unread.set(n));
  }

  /** Re-check the badge now (e.g. after an action that probably created notifications). */
  refresh() {
    this.refresh$.next();
  }

  loadLatest() {
    this.loading.set(true);
    this.api
      .latest(10)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({ next: (list) => this.items.set(list), error: () => this.items.set([]) });
  }

  markRead(n: AppNotification) {
    if (n.isRead) return;
    this.items.update((list) => list.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    this.unread.update((c) => Math.max(0, c - 1));
    this.api.markRead(n.id).subscribe({ error: () => this.refresh() });
  }

  markAllRead() {
    this.items.update((list) => list.map((x) => ({ ...x, isRead: true })));
    this.unread.set(0);
    this.api.markAllRead().subscribe({ error: () => this.refresh() });
  }

  private reset() {
    this.unread.set(0);
    this.items.set([]);
  }
}
