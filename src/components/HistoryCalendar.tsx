import { useMemo, useState } from 'react';
import { addDays, type DayStr } from '../dates';
import { dayMarks, type Skill } from '../model';
import { t } from '../strings';

type Props = { skill: Skill; today: DayStr };

/** 'YYYY-MM' for a day. */
const monthOf = (day: DayStr) => day.slice(0, 7);

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 0 = Monday … 6 = Sunday. */
function weekdayMon(day: DayStr): number {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export default function HistoryCalendar({ skill, today }: Props) {
  const marks = useMemo(() => dayMarks(skill), [skill]);

  // Earliest month worth showing: creation or the oldest history entry, whichever is first.
  const firstMonth = useMemo(() => {
    let first = skill.createdAt;
    for (const h of skill.history) if (h.date < first) first = h.date;
    return monthOf(first);
  }, [skill]);
  const lastMonth = monthOf(today);

  const [month, setMonth] = useState(lastMonth);
  const shown = month > lastMonth ? lastMonth : month < firstMonth ? firstMonth : month;

  const first = `${shown}-01`;
  const count = daysInMonth(shown);
  const lead = weekdayMon(first);
  const days = Array.from({ length: count }, (_, i) => addDays(first, i));
  const practiced = days.filter((d) => marks.get(d)?.practiced).length;

  const [y, m] = shown.split('-').map(Number);
  const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <section className="calendar">
      <div className="calendar-head">
        <button
          className="icon-btn"
          onClick={() => setMonth(shiftMonth(shown, -1))}
          disabled={shown <= firstMonth}
          aria-label={t.prevMonth}
          title={t.prevMonth}
        >
          ‹
        </button>
        <div className="calendar-title">
          <h3>{title}</h3>
          <span className="muted small">{t.practicedDays(practiced)}</span>
        </div>
        <button
          className="icon-btn"
          onClick={() => setMonth(shiftMonth(shown, 1))}
          disabled={shown >= lastMonth}
          aria-label={t.nextMonth}
          title={t.nextMonth}
        >
          ›
        </button>
      </div>

      <div className="calendar-grid" role="grid" aria-label={title}>
        {t.weekdays.map((w) => (
          <span key={w} className="calendar-wd" aria-hidden>
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => {
          const mk = marks.get(d);
          const future = d > today;
          const before = d < skill.createdAt && !mk;
          const lost = (mk?.faded ?? 0) + (mk?.removed ?? 0);
          const label = [
            d,
            mk?.practiced ? t.calPracticed : null,
            mk?.faded ? t.calFaded(mk.faded) : null,
            mk?.removed ? t.calRemoved(mk.removed) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <span
              key={d}
              role="gridcell"
              title={label}
              aria-label={label}
              className={[
                'calendar-day',
                mk?.practiced && 'is-practiced',
                d === today && 'is-today',
                (future || before) && 'is-off',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {Number(d.slice(8))}
              {lost > 0 && <i className={`calendar-dot${mk?.faded ? ' is-faded' : ''}`} aria-hidden />}
            </span>
          );
        })}
      </div>

      <div className="calendar-legend muted small">
        <span><i className="legend-swatch is-practiced" /> {t.calPracticed}</span>
        <span><i className="calendar-dot is-faded" /> {t.calLegendFaded}</span>
        <span><i className="calendar-dot" /> {t.calLegendRemoved}</span>
      </div>
    </section>
  );
}

// Exported for tests.
export { shiftMonth, weekdayMon };
