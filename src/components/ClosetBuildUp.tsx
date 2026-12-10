import type { CSSProperties } from 'react'
import { CHALLENGE_DAYS, timesWorn } from '../data/stats'
import type { Category, ClosetData, ISODate } from '../data/types'
import { routeHref } from '../navigation'
import { CATEGORY_PLURALS } from './heat'

// The heat map, drawn as a closet: one compartment per category. Each
// piece is a ball in its compartment: an empty ring until it's worn, then
// a filled ball that grows the more often it's worn. Empty compartments
// show faint placeholder dots.
//
// Two versions of the same drawing, so day 30 doesn't look like a
// different screen:
//   building (before day 30): every worn ball is apricot; it's filling up.
//   heat (day 30 on): balls worn 3+ times turn rust, so the closet shows
//     its hot spots, and each compartment opens that category's pieces.
//
// The drawing is hidden from screen readers (aria-hidden); each
// compartment has an sr-only sentence saying the same thing in words.

// How the compartments are arranged: hanging space at the top (with a
// rail), shelves below (sweaters folded, not hung), shoes along the bottom.
const LAYOUT: { category: Category; hanging?: boolean; wide?: boolean }[] = [
  { category: 'Top', hanging: true },
  { category: 'Dress', hanging: true },
  { category: 'Outerwear', hanging: true },
  { category: 'Sweater' },
  { category: 'Bottom' },
  { category: 'Bag' },
  { category: 'Eyewear' },
  { category: 'Accessory' },
  { category: 'Shoes', wide: true },
]

// The ring for "not worn": a white ball with a tan edge.
const RING = 'border-2 border-[#a8917a] bg-white'

// Ball size grows with wears, capped so a favourite doesn't take over.
// In the heat version, 3+ wears (the heat map's "hot") turn rust.
function ballClass(count: number, heat: boolean): string {
  if (count === 0) return `size-4 ${RING}`
  if (count === 1) return 'size-[18px] bg-apricot'
  if (count === 2) return 'size-[22px] bg-apricot'
  return `size-[26px] ${heat ? 'bg-rust' : 'bg-apricot'}`
}

// The legend, above the closet so you know what the balls mean first.
function Legend({ heat }: { heat: boolean }) {
  const items = heat
    ? [
        { swatch: RING, label: 'Not worn' },
        { swatch: 'bg-apricot', label: 'Once or twice' },
        { swatch: 'bg-rust', label: 'Worn 3+ times' },
      ]
    : [
        { swatch: RING, label: 'Not worn yet' },
        { swatch: 'bg-apricot', label: 'Worn (bigger = more often)' },
      ]
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] leading-[1.4] text-ink">
      {items.map(({ swatch, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3.5 rounded-full ${swatch}`} />
          {label}
        </li>
      ))}
    </ul>
  )
}

export default function ClosetBuildUp({
  data,
  today,
  heat = false,
}: {
  data: ClosetData
  today: ISODate
  heat?: boolean
}) {
  return (
    <figure className="flex flex-col items-stretch gap-3">
      <figcaption>
        <Legend heat={heat} />
      </figcaption>
      {/* The wardrobe: a rounded frame, with the gap-px grid on a tan
          background drawing the lines between compartments. */}
      <div className="overflow-hidden rounded-t-[28px] rounded-b-xl border-[3px] border-[#e0cdb8] bg-[#e0cdb8]">
        <ul className="grid grid-cols-2 gap-[3px]">
          {LAYOUT.map(({ category, hanging, wide }) => {
            const pieces = data.pieces.filter((p) => p.category === category)
            const counts = pieces.map((p) => timesWorn(data.logs, p.id, CHALLENGE_DAYS, today))
            const worn = counts.filter((c) => c > 0).length
            const notWorn = pieces.length - worn
            // In the heat version, a compartment with pieces opens its category.
            const linked = heat && pieces.length > 0

            const content = (
              <>
                <div aria-hidden="true" className="flex items-baseline justify-between gap-2 leading-[1.3]">
                  <span className="text-sm font-bold text-ink">{CATEGORY_PLURALS[category]}</span>
                  <span className="text-xs font-semibold text-ink">
                    {pieces.length > 0 ? `${worn}/${pieces.length}` : ''}
                  </span>
                </div>
                {/* The hanging rail. */}
                {hanging && <span aria-hidden="true" className="-mt-1 h-1 rounded-full bg-[#e0cdb8]" />}
                <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
                  {pieces.length === 0
                    ? [0, 1, 2].map((i) => <span key={i} className="size-4 rounded-full bg-[#f3e7da]" />)
                    : pieces.map((piece, i) => (
                        <span
                          key={piece.id}
                          title={piece.name}
                          style={{ '--i': i } as CSSProperties}
                          className={`closet-ball rounded-full ${ballClass(counts[i], heat)}`}
                        />
                      ))}
                </div>
                {/* A button-like pill, so it's clear the compartment can be
                    tapped. (The whole compartment is the link.) */}
                {linked && (
                  <span
                    aria-hidden="true"
                    className="mt-auto flex items-center gap-1 self-start rounded-full bg-[#f3e7da] px-2.5 py-1 text-xs font-bold text-ink group-hover:bg-[#ead8c4]"
                  >
                    See pieces <span className="text-sm leading-none">›</span>
                  </span>
                )}
                <span className="sr-only">
                  {pieces.length === 0
                    ? `${CATEGORY_PLURALS[category]}: nothing yet.`
                    : heat
                      ? `${CATEGORY_PLURALS[category]}: ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}, ${notWorn} not worn in 30 days.`
                      : `${CATEGORY_PLURALS[category]}: ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}, ${worn} worn so far.`}
                </span>
              </>
            )

            const box = 'flex min-h-[96px] flex-col gap-2 bg-[#fffaf4] px-3 pt-2.5 pb-3'
            return (
              <li key={category} className={`flex ${wide ? 'col-span-2' : ''}`}>
                {linked ? (
                  <a
                    href={routeHref('heatmap', category)}
                    className={`${box} group flex-1 hover:bg-white active:bg-[#f6ece1]`}
                  >
                    {content}
                  </a>
                ) : (
                  <div className={`${box} flex-1`}>{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </figure>
  )
}
