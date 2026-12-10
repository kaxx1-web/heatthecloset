import type { ClosetData, ISODate } from '../data/types'
import { challengeReport, timesPhrase } from '../data/stats'
import { routeHref } from '../navigation'
import chevronRight from '../assets/figma/chevron-right.svg'
import PieceIcon from './PieceIcon'

const FORGOTTEN_SHOWN = 3 // the rest are in the closet below

// The full report at the end of the challenge, at the top of the heat map
// from day 30: how much of your closet you used, your favourite, and the
// pieces you forgot, each linking to its page.
//
// It's a <details> dropdown, closed at first, so it doesn't push the closet
// down: the summary row shows the headline, tapping it shows the rest.
// <details> is built in: keyboard, screen readers and "find in page" all
// work without any script. No heading inside <summary>: screen readers
// expose it as a button and would drop the heading.
export default function ThirtyDayReport({ data, startDate }: { data: ClosetData; startDate: ISODate }) {
  const report = challengeReport(data, startDate)
  const percent = report.totalPieces === 0 ? 0 : Math.round((report.piecesWorn / report.totalPieces) * 100)

  return (
    <details className="group surface rounded-[18px]">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[18px] p-4 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-1 flex-col gap-0.5 leading-[1.4]">
          <span className="text-lg font-bold text-ink">Your 30-day report</span>
          <span className="text-sm text-ink-soft">
            You wore {percent}% of your closet: {report.piecesWorn} of {report.totalPieces} pieces.
          </span>
        </span>
        {/* Points right when closed, down when open. */}
        <img src={chevronRight} width={20} height={20} alt="" className="shrink-0 transition-transform group-open:rotate-90" />
      </summary>

      <div className="flex flex-col gap-3.5 px-4 pb-4">

      {/* <dl> pairs each label with its value for screen readers. */}
      <dl className="grid grid-cols-2 gap-2 leading-[1.4]">
        <div className="flex flex-col gap-0.5 rounded-[14px] bg-fog p-3">
          <dt className="text-[13px] text-ink-soft">Days logged</dt>
          <dd className="text-[18px] font-bold text-ink">{report.daysLogged} of 30</dd>
        </div>
        <div className="flex flex-col gap-0.5 rounded-[14px] bg-fog p-3">
          <dt className="text-[13px] text-ink-soft">Most worn</dt>
          <dd className="truncate text-[18px] font-bold text-ink">
            {report.mostWorn ? report.mostWorn.piece.name : '—'}
          </dd>
          {report.mostWorn && <dd className="text-[13px] text-ink-soft">{timesPhrase(report.mostWorn.count)}</dd>}
        </div>
      </dl>

      {report.forgotten.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-[1.4] font-bold text-ink">
            Forgotten: {report.forgotten.length} {report.forgotten.length === 1 ? 'piece' : 'pieces'} never worn
            during the challenge
          </h2>
          <ul className="flex flex-col gap-1.5">
            {report.forgotten.slice(0, FORGOTTEN_SHOWN).map((piece) => (
              <li key={piece.id}>
                <a
                  href={routeHref('item', piece.id)}
                  className="flex items-center gap-2.5 rounded-xl bg-fog px-2 py-1.5 hover:bg-[#ebebeb]"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
                    <PieceIcon pieceId={piece.id} category={piece.category} iconSize={24} />
                  </div>
                  <span className="flex-1 text-sm font-semibold text-ink">{piece.name}</span>
                  <span aria-hidden="true" className="text-xl text-[#9a9a9a]">
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {report.forgotten.length > FORGOTTEN_SHOWN && (
            <p className="text-[13px] leading-[1.4] text-ink-soft">
              The rest are the white circles in your closet below.
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm leading-[1.4] text-ink">You wore every piece at least once. Nothing forgotten!</p>
      )}

      {/* Pieces added near the end haven't had a fair chance, so they're
          not counted as forgotten (or in the percentage above). */}
      {report.tooNew.length > 0 && (
        <p className="text-[13px] leading-[1.4] text-ink-soft">
          Not counted: {report.tooNew.length} {report.tooNew.length === 1 ? 'piece' : 'pieces'} added in the last
          week. Too new to tell.
        </p>
      )}
      </div>
    </details>
  )
}
