import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { Interview } from '@shared/models/application.models';

export const IST_OFFSET_MS = 5.5 * 3600_000;
const DAY_MS = 86_400_000;
export const START_HOUR = 8;
export const END_HOUR = 20;
const ROW_PX = 56; // height of one hour row

/** Monday 00:00 IST of the week containing `d`, as an absolute instant. */
export function istWeekStart(d: Date = new Date()): Date {
  const ist = new Date(d.getTime() + IST_OFFSET_MS); // UTC fields now read as IST wall-clock
  const offset = (ist.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - offset) - IST_OFFSET_MS);
}

export interface PlacedInterview {
  iv: Interview;
  dayIndex: number;
  top: number;
  height: number;
  lane: number;
  lanes: number;
  startLabel: string;
}

const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });

/**
 * Custom week view: 7 columns × hourly rows (08:00–20:00 IST), interviews positioned with CSS grid +
 * absolute offsets; overlapping interviews are laid out side by side (simple lane assignment).
 */
@Component({
  selector: 'app-week-calendar',
  templateUrl: './week-calendar.component.html',
  styleUrl: './week-calendar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--row-px]': 'rowPx + "px"' },
})
export class WeekCalendarComponent {
  readonly interviews = input.required<Interview[]>();
  readonly weekStart = model<Date>(istWeekStart());
  readonly selectInterview = output<Interview>();

  protected readonly rowPx = ROW_PX;
  protected readonly hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

  protected readonly days = computed(() => {
    const start = this.weekStart().getTime();
    // 00:00 IST today, as an absolute instant
    const todayStart = Math.floor((Date.now() + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS;
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start + i * DAY_MS);
      return { index: i, label: dayFmt.format(d), isToday: d.getTime() === todayStart };
    });
  });

  protected readonly rangeLabel = computed(() => {
    const s = this.weekStart();
    const e = new Date(s.getTime() + 6 * DAY_MS);
    return `${dayFmt.format(s)} – ${dayFmt.format(e)}`;
  });

  protected readonly placed = computed<PlacedInterview[]>(() => {
    const weekMs = this.weekStart().getTime();
    const minTop = 0;
    const maxTop = (END_HOUR - START_HOUR) * ROW_PX;
    const items = this.interviews()
      .map((iv) => {
        const start = new Date(iv.scheduledAt).getTime();
        const dayIndex = Math.floor((start - weekMs) / DAY_MS);
        const minutesIntoDay = ((start + IST_OFFSET_MS) % DAY_MS) / 60_000;
        const fromStart = minutesIntoDay - START_HOUR * 60;
        const top = Math.max(minTop, Math.min(maxTop - 14, (fromStart / 60) * ROW_PX));
        const height = Math.max(22, Math.min(maxTop - top, (iv.durationMinutes / 60) * ROW_PX));
        return { iv, dayIndex, top, height, lane: 0, lanes: 1, start, end: start + iv.durationMinutes * 60_000, startLabel: timeFmt.format(start) };
      })
      .filter((p) => p.dayIndex >= 0 && p.dayIndex < 7)
      .sort((a, b) => a.start - b.start || b.end - a.end);

    // lane assignment per day: clusters of overlapping interviews share the column width
    for (let day = 0; day < 7; day++) {
      const list = items.filter((p) => p.dayIndex === day);
      let cluster: typeof list = [];
      let clusterEnd = -Infinity;
      const flush = () => {
        const laneEnds: number[] = [];
        for (const p of cluster) {
          let lane = laneEnds.findIndex((end) => end <= p.start);
          if (lane < 0) lane = laneEnds.push(0) - 1;
          laneEnds[lane] = p.end;
          p.lane = lane;
        }
        for (const p of cluster) p.lanes = Math.max(1, laneEnds.length);
        cluster = [];
      };
      for (const p of list) {
        if (p.start >= clusterEnd && cluster.length) flush();
        cluster.push(p);
        clusterEnd = Math.max(clusterEnd, p.end);
      }
      if (cluster.length) flush();
    }
    return items.map(({ start: _s, end: _e, ...rest }) => rest);
  });

  protected readonly outsideHours = computed(() => {
    const weekMs = this.weekStart().getTime();
    return this.interviews().filter((iv) => {
      const start = new Date(iv.scheduledAt).getTime();
      const inWeek = start >= weekMs && start < weekMs + 7 * DAY_MS;
      const h = ((start + IST_OFFSET_MS) % DAY_MS) / 3_600_000;
      return inWeek && (h < START_HOUR || h >= END_HOUR);
    }).length;
  });

  shift(weeks: number) {
    this.weekStart.update((d) => new Date(d.getTime() + weeks * 7 * DAY_MS));
  }

  today() {
    this.weekStart.set(istWeekStart());
  }
}
