import type { CSSProperties } from 'react'
import { CHALLENGE_DAYS, timesWorn } from '../data/stats'
import type { Category, ClosetData, ISODate } from '../data/types'
import { CATEGORY_PLURALS } from './heat'

// The heat map before day 30: a closet drawn as compartments, one per
// category, that fills up as you go. Each piece is a ball in its
// compartment: an empty ring until it's worn, then a filled ball that
// grows the more often it's worn. Empty compartments show faint
// placeholder dots, like a skeleton of the map to come.
//
// The drawing is hidden from screen readers (aria-hidden); each
// compartment has an sr-only sentence saying the same thing in words.

// How the compartments are arranged: hanging space at the top (with a
// rail), shelves below, shoes along the bottom.
const LAYOUT: { category: Category; hanging?: boolean; wide?: boolean }[] = [
  { category: 'Top', hanging: true },
  { category: 'Dress', hanging: true },
  { category: 'Outerwear', hanging: true },
  { category: 'Bottom' },
  { category: 'Bag' },
  { category: 'Accessory' },
  { category: 'Shoes', wide: true },
]

// Ball size grows with wears, capped so a favourite doesn't take over.
function ballClass(count: number): string {
  if (count === 0) return 'size-4 border-2 border-[#a8917a]'
  if (count === 1) return 'size-[18px] bg-apricot'
  if (count === 2) return 'size-[22px] bg-apricot'
  return 'size-[26px] bg-apricot'
}

export default function ClosetBuildUp({ data, today }: { data: ClosetData; today: ISODate }) {
  return (
    <figure className="flex flex-col items-stretch gap-3">
      {/* Legend, above the closet so you know what the balls mean first. */}
      <figcaption>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] leading-[1.4] text-ink">
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3.5 rounded-full border-2 border-[#a8917a]" />
            Not worn yet
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3.5 rounded-full bg-apricot" />
            Worn (bigger = more often)
          </li>
        </ul>
      </figcaption>
      {/* The wardrobe: a rounded frame, with the gap-px grid on a tan
          background drawing the lines between compartments. */}
      <div className="overflow-hidden rounded-t-[28px] rounded-b-xl border-[3px] border-[#e0cdb8] bg-[#e0cdb8]">
        <ul className="grid grid-cols-2 gap-[3px]">
          {LAYOUT.map(({ category, hanging, wide }) => {
            const pieces = data.pieces.filter((p) => p.category === category)
            const counts = pieces.map((p) => timesWorn(data.logs, p.id, CHALLENGE_DAYS, today))
            const worn = counts.filter((c) => c > 0).length
            return (
              <li
                key={category}
                className={`flex min-h-[96px] flex-col gap-2 bg-[#fffaf4] px-3 pt-2.5 pb-3 ${wide ? 'col-span-2' : ''}`}
              >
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
                          className={`closet-ball rounded-full ${ballClass(counts[i])}`}
                        />
                      ))}
                </div>
                <span className="sr-only">
                  {pieces.length === 0
                    ? `${CATEGORY_PLURALS[category]}: nothing yet.`
                    : `${CATEGORY_PLURALS[category]}: ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}, ${worn} worn so far.`}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </figure>
  )
}
