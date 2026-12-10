import PieceIcon from '../components/PieceIcon'
import HeatBar from '../components/HeatBar'
import { CATEGORY_PLURALS, countLevels, piecesByHeat } from '../components/heat'
import { BackLink } from '../components/onboarding'
import { formatDotDate } from '../data/dates'
import { timesPhrase, unwornPhrase } from '../data/stats'
import type { Category, ClosetData, ISODate } from '../data/types'
import { routeHref } from '../navigation'

type Props = {
  data: ClosetData
  category: Category
  today: ISODate
}

// One heat map category, opened by tapping its card. There's no Figma
// frame, so it reuses the heat map's colors and Home's card shapes.
export default function HeatCategoryScreen({ data, category, today }: Props) {
  const items = piecesByHeat(
    data.pieces.filter((p) => p.category === category),
    data.logs,
    today,
  )
  const counts = countLevels(items)

  return (
    <div className="flex flex-col gap-4 px-5 pt-17 pb-4">
      <BackLink href={routeHref('heatmap')} label="Heat map" />
      <div className="flex flex-col gap-1">
        <h1 tabIndex={-1} className="text-[29px] leading-[1.15] font-extrabold text-ink">
          {CATEGORY_PLURALS[category]}
        </h1>
        <p className="text-[16px] leading-[1.4] text-ink-soft">
          {counts.cold} of {items.length} not worn lately
          {counts.new > 0 && `, ${counts.new} too new to tell`}. Least worn first.
        </p>
      </div>
      <HeatBar counts={counts} />

      <ul className="flex flex-col gap-2.5">
        {items.map(({ piece, count, last }) => (
          <li key={piece.id}>
            <a
              href={routeHref('item', piece.id)}
              className="flex items-center gap-2.5 rounded-[14px] bg-white px-2.5 py-2 hover:bg-[#fafafa]"
            >
              {/* A plain grey tile; the text says how often it's been worn. */}
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-fog">
                <PieceIcon pieceId={piece.id} category={category} iconSize={32} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-px leading-[1.4]">
                <span className="text-sm font-bold text-ink">{piece.name}</span>
                <span className="text-xs text-ink-soft">
                  {count === 0 ? unwornPhrase(piece, today) : `Worn ${timesPhrase(count)} in 30 days`}
                  {last ? ` • Last worn ${formatDotDate(last)}` : ' • Never logged'}
                </span>
              </div>
              <span aria-hidden="true" className="text-xl text-[#9a9a9a]">
                ›
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
