import { addDays, weekdayIndex } from '../data/dates'
import { currentStreak } from '../data/stats'
import type { ISODate, Log } from '../data/types'

const DAYS = [
  { letter: 'M', name: 'Monday' },
  { letter: 'T', name: 'Tuesday' },
  { letter: 'W', name: 'Wednesday' },
  { letter: 'T', name: 'Thursday' },
  { letter: 'F', name: 'Friday' },
  { letter: 'S', name: 'Saturday' },
  { letter: 'S', name: 'Sunday' },
]

// Home's "This week": Monday to Sunday, with a filled circle for each day
// you logged an outfit, and your current streak. Each day says the same
// thing in words for screen readers; the circles are hidden from them.
export default function WeekStrip({ logs, today }: { logs: Log[]; today: ISODate }) {
  const monday = addDays(today, -weekdayIndex(today))
  const logged = new Set(logs.map((log) => log.date))
  const streak = currentStreak(logs, today)

  return (
    <section aria-labelledby="week-title" className="surface flex flex-col gap-3 rounded-[18px] p-4">
      <div className="flex items-center justify-between leading-[1.4]">
        <h2 id="week-title" className="text-lg font-bold text-ink">
          This week
        </h2>
        <p className="text-sm text-ink-soft">
          {streak === 0 ? 'No streak yet' : `${streak}-day streak`}
        </p>
      </div>
      <ol className="flex justify-between">
        {DAYS.map(({ letter, name }, i) => {
          const date: ISODate = addDays(monday, i)
          const isToday = date === today
          const future = date > today
          const done = logged.has(date)
          const status = done ? 'logged' : future ? 'coming up' : isToday ? 'not logged yet' : 'not logged'
          return (
            <li key={date} className="flex flex-col items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`text-xs leading-none ${isToday ? 'font-extrabold text-ink' : 'font-semibold text-ink-soft'}`}
              >
                {letter}
              </span>
              <span
                aria-hidden="true"
                className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${
                  done
                    ? 'bg-[#b34c19] text-white'
                    : future
                      ? 'bg-[#f6f6f6]'
                      : isToday
                        ? 'bg-white ring-2 ring-ink ring-inset'
                        : 'bg-[#ececec]'
                }`}
              >
                {done && '✓'}
              </span>
              <span className="sr-only">
                {isToday ? `Today, ${name}` : name}: {status}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
