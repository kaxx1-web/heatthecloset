import type { CSSProperties } from 'react'
import bellIcon from '../assets/figma/bell.svg'
import plusIcon from '../assets/figma/plus.svg'
import lockIcon from '../assets/figma/lock.svg'
import PieceIcon from '../components/PieceIcon'
import ProgressBar, { daysToGo } from '../components/ProgressBar'
import WeekStrip from '../components/WeekStrip'
import { formatLongDate } from '../data/dates'
import {
  CHALLENGE_DAYS,
  activePlans,
  dayNumber,
  piecesWornCount,
  suggestOutfit,
  timesPhrase,
  timesWorn,
} from '../data/stats'
import type { ClosetData, ISODate, Profile } from '../data/types'
import { routeHref } from '../navigation'

type Props = {
  data: ClosetData
  profile: Profile
  today: ISODate
}

// Under each piece of the suggested outfit: "Not worn" or "Worn 3×".
// The × is read aloud as "times" by screen readers via the sr-only text.
// Suggested outfit tiles are white, with the heat map's colors as a thin
// outline only, so they stay calm: tan = not worn, orange = 1–2 times,
// rust = 3+ times (last 30 days). The "wear again" piece gets a soft peach
// fill and no outline, so it's the one that stands out.
function heatTile(count: number, focus: boolean): string {
  if (focus) return 'bg-peach'
  if (count === 0) return 'bg-white ring-2 ring-inset ring-[#e0cdb8]'
  if (count <= 2) return 'bg-white ring-2 ring-inset ring-apricot'
  return 'bg-white ring-2 ring-inset ring-rust'
}

function wornLabel(count: number) {
  if (count === 0) return 'Not worn'
  return (
    <>
      Worn {count}
      <span aria-hidden="true">×</span>
      <span className="sr-only"> {count === 1 ? 'time' : 'times'}</span>
    </>
  )
}

// Figma: "06 Home, day 12 of 30"
export default function HomeScreen({ data, profile, today }: Props) {
  const day = dayNumber(profile.startDate, today)
  const daysLogged = data.logs.filter((log) => log.date >= profile.startDate).length
  const piecesWorn = piecesWornCount(data.logs, profile.startDate)
  const suggestion = suggestOutfit(data.pieces, data.logs, today)
  const plans = activePlans(data, today)
  const loggedToday = data.logs.some((log) => log.date === today)

  return (
    // pb-24 keeps the last section clear of the floating + button.
    <div className="flex flex-col gap-[18px] px-5 pt-19 pb-24">
      <header className="flex items-start">
        <div className="flex flex-1 flex-col gap-0.5">
          <p className="text-sm leading-[1.4] text-ink-soft">{formatLongDate(today)}</p>
          <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-ink">
            Hello, {profile.name}.
          </h1>
        </div>
        {/* Notifications aren't built yet, so the bell is only decoration. */}
        <div aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-fog">
          <img src={bellIcon} width={22} height={22} alt="" />
        </div>
      </header>

      {/* Once today is logged, the + button goes away and this takes its
          place. */}
      {loggedToday && (
        <a
          href={routeHref('logged')}
          className="surface flex min-h-[52px] items-center gap-3 rounded-[18px] px-4 py-3 hover:bg-white"
        >
          <span className="flex-1 leading-[1.4]">
            <span className="block text-[16px] font-bold text-ink">Today’s outfit is logged</span>
            <span className="block text-sm text-ink-soft">See what you wore today</span>
          </span>
          <span aria-hidden="true" className="text-xl text-[#9a9a9a]">
            ›
          </span>
        </a>
      )}

      <section aria-labelledby="progress-title" className="surface flex flex-col gap-2.5 rounded-[18px] p-4">
        <div className="flex items-center justify-between leading-[1.4]">
          <h2 id="progress-title" className="text-lg font-bold text-ink">
            Day {day} of {CHALLENGE_DAYS}
          </h2>
          <p className="text-sm text-ink-soft">{daysToGo(day)}</p>
        </div>
        <ProgressBar day={day} />
        <p className="text-sm leading-[1.4] text-ink-soft">
          {piecesWorn} different {piecesWorn === 1 ? 'piece' : 'pieces'} worn so far
        </p>
        {/* Where the heat map stands. The day before the last day, a
            heads-up instead: the challenge ends tomorrow. The triangle is
            decoration; the words carry the warning. */}
        {day >= CHALLENGE_DAYS ? (
          <a
            href={routeHref('heatmap')}
            className="flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4"
          >
            Your heat map is ready. Take a look.
          </a>
        ) : day < CHALLENGE_DAYS - 1 ? (
          <div className="flex items-center gap-2.5">
            <img src={lockIcon} width={20} height={20} alt="" />
            <p className="flex-1 text-sm leading-[1.4] text-ink-soft">Your heat map unlocks on day {CHALLENGE_DAYS}.</p>
          </div>
        ) : (
          <p className="flex items-start gap-2.5 rounded-xl bg-apricot px-3 py-2.5 text-sm leading-[1.4] text-ink">
            <svg aria-hidden="true" viewBox="0 0 24 24" width={20} height={20} className="mt-px shrink-0">
              <path d="M12 2.5 1.5 21h21L12 2.5Z" fill="var(--color-rust)" strokeLinejoin="round" />
              <path d="M12 9v5.5" stroke="white" strokeWidth={2.2} strokeLinecap="round" />
              <circle cx={12} cy={17.6} r={1.3} fill="white" />
            </svg>
            <span>
              <strong>Heads up: tomorrow is day {CHALLENGE_DAYS}.</strong> Your heat map unlocks then, so
              keep logging your outfits.
            </span>
          </p>
        )}
      </section>

      <WeekStrip logs={data.logs} today={today} />

      {/* Pieces saved with "Wear it this week" on the item detail screen.
          Each one drops off after 7 days, or once it's been worn. */}
      {plans.length > 0 && (
        // A white card like the others on Home (peach blended into the
        // page background). The rows inside are light grey.
        <section aria-labelledby="plans-title" className="surface flex flex-col gap-2.5 rounded-[18px] p-4">
          <h2 id="plans-title" className="text-lg leading-[1.4] font-bold text-ink">
            Wear it this week
          </h2>
          <ul className="flex flex-col gap-2">
            {plans.map((piece) => (
              <li key={piece.id}>
                <a
                  href={routeHref('item', piece.id)}
                  className="flex items-center gap-2.5 rounded-xl bg-fog px-2.5 py-2 hover:bg-[#ebebeb]"
                >
                  <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                    <PieceIcon pieceId={piece.id} category={piece.category} iconSize={32} />
                  </div>
                  <span className="flex-1 text-sm font-bold text-ink">{piece.name}</span>
                  <span aria-hidden="true" className="text-xl text-[#9a9a9a]">
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="suggested-title" className="surface flex flex-col gap-2.5 rounded-[18px] p-4">
        <div className="flex items-center justify-between leading-[1.4]">
          <h2 id="suggested-title" className="text-lg font-bold text-ink">
            Suggested outfit
          </h2>
          <p className="text-sm text-ink-soft">
            From your {daysLogged} {daysLogged === 1 ? 'day' : 'days'}
          </p>
        </div>
        {suggestion ? (
          <>
            {/* One look built around the forgotten piece: it comes first,
                tagged "Wear again", joined by + to your go-to pieces. The
                + signs are decoration (aria-hidden). */}
            <ul className="flex items-start">
              {[suggestion.focus, ...suggestion.outfit.filter((p) => p.id !== suggestion.focus.id)].map(
                (piece, i) => {
                  const count = timesWorn(data.logs, piece.id, CHALLENGE_DAYS, today)
                  const focus = piece.id === suggestion.focus.id
                  const tile = heatTile(count, focus)
                  return (
                    <li key={piece.id} className="flex min-w-0 flex-1 items-start">
                      {i > 0 && (
                        <span aria-hidden="true" className="flex h-[88px] w-4 shrink-0 items-center justify-center text-base font-bold text-[#9a9a9a]">
                          +
                        </span>
                      )}
                      <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
                        {/* p-1: if the piece has its own photo, the heat color
                            still shows as a frame around it. */}
                        <div className={`flex h-[88px] w-full items-center justify-center overflow-hidden rounded-xl p-1 ${tile}`}>
                          <PieceIcon
                            pieceId={piece.id}
                            category={piece.category}
                            iconSize={40}
                            photoClassName="rounded-lg"
                          />
                        </div>
                        <span
                          className={`text-[11px] leading-[1.3] font-bold tracking-[0.04em] uppercase ${focus ? 'text-[#b34c19]' : 'text-ink-soft'}`}
                        >
                          {focus ? 'Wear again' : 'Go-to'}
                        </span>
                        <span className="line-clamp-2 text-center text-xs leading-[1.3] text-ink">{piece.name}</span>
                        {/* Times worn in the last 30 days. */}
                        <span className="text-center text-xs leading-[1.3] text-ink-soft">{wornLabel(count)}</span>
                      </div>
                    </li>
                  )
                },
              )}
            </ul>
            <p className="text-sm leading-[1.4] text-ink-soft">
              Your {suggestion.focus.name}{' '}
              {suggestion.focusCount === 0
                ? 'hasn’t been worn in 30 days.'
                : `has only been worn ${timesPhrase(suggestion.focusCount)}.`}{' '}
              Try it with what you wear most.
            </p>
          </>
        ) : (
          <p className="text-sm leading-[1.4] text-ink-soft">
            Log a few outfits and we’ll suggest one here.
          </p>
        )}
      </section>

      {/* Log today's outfit: a round + floating above the tab bar, in the
          same max-width column as the app so it lines up on wide screens.
          The wrapper ignores taps (pointer-events-none) so only the button
          itself is clickable. Hidden once today is logged. */}
      {!loggedToday && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-10 mx-auto flex max-w-[440px] justify-end px-5">
          <a
            href={routeHref('photo')}
            className="pointer-events-auto flex size-14 items-center justify-center rounded-full bg-ink text-white shadow-[0_4px_14px_rgb(0_0_0/0.25)] transition-[scale,box-shadow] duration-150 ease-out hover:shadow-[0_6px_18px_rgb(0_0_0/0.3)] motion-safe:active:scale-95"
          >
            <span
              aria-hidden="true"
              style={{ '--icon': `url("${plusIcon}")` } as CSSProperties}
              className="size-7 bg-current [mask:var(--icon)_center/contain_no-repeat]"
            />
            <span className="sr-only">Log today’s outfit</span>
          </a>
        </div>
      )}
    </div>
  )
}
