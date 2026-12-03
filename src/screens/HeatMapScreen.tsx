import { useRef, useState } from 'react'
import closeIcon from '../assets/figma/close.svg'
import lockIcon from '../assets/figma/lock.svg'
import AddPieceSheet, { openAddPieceSheet } from '../components/AddPieceSheet'
import ClosetBuildUp from '../components/ClosetBuildUp'
import GarmentIcon from '../components/GarmentIcon'
import HeatBar from '../components/HeatBar'
import { CATEGORY_PLURALS, HEAT, HEAT_ORDER, countLevels, piecesByHeat } from '../components/heat'
import { DashedAddButton } from '../components/onboarding'
import { CHALLENGE_DAYS, dayNumber } from '../data/stats'
import { addPiece, dismissTip, isTipDismissed, markWornToday } from '../data/storage'
import { CATEGORIES } from '../data/types'
import type { ClosetData, ISODate, Profile } from '../data/types'
import { routeHref } from '../navigation'

type Props = {
  data: ClosetData
  profile: Profile
  today: ISODate
  onChange: (next: ClosetData) => void
}

// Figma: "11 Heat map". Counts the pieces saved in your closet.
export default function HeatMapScreen({ data, profile, today, onChange }: Props) {
  const day = dayNumber(profile.startDate, today)
  const sheetRef = useRef<HTMLDialogElement>(null)
  // The "how this works" tip on the locked screen, shown until closed once.
  const [showTip, setShowTip] = useState(() => !isTipDismissed('heatmap'))

  // Not in the Figma frame. Since the Closet tab was removed, this is the
  // only place to add pieces you own but haven't worn (while logging, a new
  // piece is marked as worn today). Tick "I'm wearing it today" to log it
  // as worn too. Those unworn pieces are what the heat
  // map is for, so it's on both the locked and unlocked screens.
  const addPieceControls = (
    <>
      <DashedAddButton label="Add a new piece" onClick={() => openAddPieceSheet(sheetRef)} />
      <AddPieceSheet
        dialogRef={sheetRef}
        existingNames={data.pieces.map((p) => p.name)}
        offerWornToday
        onAdd={(name, category, wornToday) => {
          const next = addPiece(data, name, category, today)
          const newPiece = next.pieces[next.pieces.length - 1]
          onChange(wornToday ? markWornToday(next, newPiece.id, today) : next)
        }}
      />
    </>
  )

  if (day < CHALLENGE_DAYS) {
    const left = CHALLENGE_DAYS - day
    return (
      <div className="flex flex-col gap-[18px] px-5 pt-19 pb-4">
        <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-ink">
          Heat map
        </h1>
        <p className="-mt-2 flex items-center gap-2 text-base leading-[1.4] font-semibold text-ink">
          <img src={lockIcon} width={18} height={18} alt="" />
          Unlocks in {left} {left === 1 ? 'day' : 'days'}
        </p>

        {/* A one-time tip: once closed, it stays closed (see dismissTip). */}
        {showTip && (
          <aside
            aria-label="Tip"
            className="flex items-start gap-3 rounded-[18px] bg-white/75 py-3 pr-2 pl-4 leading-[1.4] text-ink"
          >
            <p className="flex-1 pt-1.5 text-sm">
              <strong>Your closet fills up as you log.</strong> Add pieces you own but haven’t
              worn too, so the map is accurate.
            </p>
            <button
              type="button"
              onClick={() => {
                dismissTip('heatmap')
                setShowTip(false)
                // The button is about to disappear: keep keyboard focus on
                // the page instead of losing it.
                document.querySelector<HTMLElement>('main h1')?.focus()
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-fog"
            >
              <img src={closeIcon} width={18} height={18} alt="" />
              <span className="sr-only">Close tip</span>
            </button>
          </aside>
        )}

        <ClosetBuildUp data={data} today={today} />

        {/* aria-live: after adding a piece, screen readers hear the new count. */}
        <p aria-live="polite" className="text-sm leading-[1.4] text-ink">
          {data.pieces.length} {data.pieces.length === 1 ? 'piece' : 'pieces'} saved so far
        </p>
        {addPieceControls}
      </div>
    )
  }

  // One card per category that has pieces, the most "not worn" first.
  const groups = CATEGORIES.map((category) => {
    const items = piecesByHeat(
      data.pieces.filter((p) => p.category === category),
      data.logs,
      today,
    )
    return { category, total: items.length, counts: countLevels(items) }
  })
    .filter((group) => group.total > 0)
    .sort((a, b) => b.counts.cold / b.total - a.counts.cold / a.total || b.total - a.total)

  const notWorn = groups.reduce((sum, g) => sum + g.counts.cold, 0)

  return (
    <div className="flex flex-col gap-4 px-5 pt-19 pb-4">
      <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-ink">
        Closet heat
      </h1>
      <div className="flex flex-col gap-0.5 leading-[1.4] text-ink-soft">
        <p className="text-base">
          {notWorn} of {data.pieces.length} pieces not worn in the last 30 days
        </p>
        <p className="text-[14px]">Pieces show up here once you’ve logged or added them</p>
      </div>

      {/* Legend: a list, so screen readers say "list, 3 items". */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {HEAT_ORDER.map((level) => (
          <li key={level} className="flex items-center gap-1.5 text-[14px] leading-[1.4] text-ink">
            <span aria-hidden="true" className={`size-3.5 rounded border border-[#d9d9d9] ${HEAT[level].bg}`} />
            {HEAT[level].label}
          </li>
        ))}
      </ul>

      {data.pieces.length === 0 ? (
        <p className="text-sm text-ink-soft">No pieces yet. Add one below, or log an outfit from Home.</p>
      ) : (
        // odd:last:col-span-2 = if the last card is alone in its row,
        // stretch it across both columns (like "Bottoms" in Figma).
        <ul className="grid grid-cols-2 gap-2.5">
          {groups.map(({ category, total, counts }) => (
            <li key={category} className="odd:last:col-span-2">
              <a
                href={routeHref('heatmap', category)}
                className="surface flex h-full flex-col gap-2.5 rounded-2xl border-[1.5px] border-[#e0e0e0] p-3 hover:bg-white"
              >
                <div className="flex items-center gap-2">
                  <GarmentIcon category={category} size={48} />
                  <div className="flex min-w-0 flex-1 flex-col leading-[1.4]">
                    <span className="text-[16px] font-bold text-ink">{CATEGORY_PLURALS[category]}</span>
                    <span className="text-[14px] text-ink-soft">
                      {counts.cold} of {total} not worn
                    </span>
                  </div>
                </div>
                <HeatBar counts={counts} />
              </a>
            </li>
          ))}
        </ul>
      )}

      {addPieceControls}
    </div>
  )
}
