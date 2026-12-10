import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import calendarIcon from '../assets/figma/calendar-white.svg'
import checkIcon from '../assets/figma/check-dark.svg'
import ConfirmDialog, { openConfirmDialog } from '../components/ConfirmDialog'
import CategoryIcon from '../components/CategoryIcon'
import { HEAT } from '../components/heat'
import { BackLink } from '../components/onboarding'
import PieceIcon from '../components/PieceIcon'
import { usePiecePhoto } from '../components/piecePhotos'
import { onboardingPrimary, softButton } from '../components/ui'
import { formatDotDate } from '../data/dates'
import { preparePhoto } from '../data/photos'
import { CHALLENGE_DAYS, activePlans, goesWith, heatLevel, lastWorn, timesPhrase, timesWorn, timesWornEver, unwornPhrase } from '../data/stats'
import { cancelPlan, markWornToday, planThisWeek, removePiece } from '../data/storage'
import type { ClosetData, ISODate, Piece } from '../data/types'
import { navigate, routeHref } from '../navigation'

type Props = {
  data: ClosetData
  piece: Piece
  today: ISODate
  onChange: (next: ClosetData) => void
  // Saves (Blob) or removes (null) this piece's photo; false if it failed.
  onPhotoChange: (photo: Blob | null) => Promise<boolean>
}


// Figma: "14 Item detail"
export default function ItemScreen({ data, piece, today, onChange, onPhotoChange }: Props) {
  const confirmRef = useRef<HTMLDialogElement>(null)
  const [message, setMessage] = useState('')
  const [savingPhoto, setSavingPhoto] = useState(false)
  const photo = usePiecePhoto(piece.id)

  const level = heatLevel(data.logs, piece, today)
  // The label under the name. Unworn pieces say how long they've been
  // tracked, so a piece added last week isn't called unused for a month.
  const status =
    level === 'hot' ? 'Worn 3+ times' : level === 'warm' ? 'Worn once or twice' : unwornPhrase(piece, today)
  const last = lastWorn(data.logs, piece.id)
  const ever = timesWornEver(data.logs, piece.id)
  const partners = goesWith(piece, data.pieces, data.logs, today)
  const planned = activePlans(data, today).some((p) => p.id === piece.id)
  const wornToday = data.logs.some((log) => log.date === today && log.pieceIds.includes(piece.id))
  const backHref = routeHref('heatmap', piece.category)

  function togglePlan() {
    if (planned) {
      onChange(cancelPlan(data, piece.id))
      setMessage('Removed from this week.')
    } else {
      onChange(planThisWeek(data, piece.id, today))
      setMessage('Saved. You’ll see it on Home this week.')
    }
  }

  function wearToday() {
    onChange(markWornToday(data, piece.id, today))
    setMessage(`Added to today’s outfit. Worn ${timesPhrase(timesWorn(data.logs, piece.id, CHALLENGE_DAYS, today) + 1)} in 30 days.`)
  }

  // The file input's change event: shrink the chosen photo, then save it.
  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = '' // so choosing the same file again still fires "change"
    if (!file) return
    setSavingPhoto(true)
    try {
      const saved = await onPhotoChange(await preparePhoto(file))
      setMessage(saved ? 'Photo saved.' : 'Couldn’t save the photo in this browser.')
    } catch {
      setMessage('That file couldn’t be opened as a photo. Try a JPEG or PNG.')
    } finally {
      setSavingPhoto(false)
    }
  }

  async function removePhoto() {
    await onPhotoChange(null)
    setMessage('Photo removed.')
  }

  function remove() {
    void onPhotoChange(null)
    onChange(removePiece(data, piece.id))
    navigate('heatmap', piece.category)
  }

  // Capitalized for the stat card: "Once", "Twice", "5 times", "Never".
  const timesLabel = ever === 0 ? 'Never' : timesPhrase(ever).replace(/^./, (c) => c.toUpperCase())

  return (
    <div className="flex flex-1 flex-col gap-3.5 px-5 pt-17 pb-6">
      <BackLink href={backHref} label="Back" historyBack />

      {/* A plain grey panel: the heat level is in the label under the name. */}
      <div className="flex h-60 shrink-0 items-center justify-center rounded-[20px] bg-fog">
        {photo ? (
          <img src={photo} width={208} height={208} alt={`Photo of ${piece.name}`} className="aspect-square rounded-2xl object-cover" />
        ) : (
          <span className="text-ink-soft">
            <CategoryIcon category={piece.category} size={96} />
          </span>
        )}
      </div>

      {/* Not in the Figma frame. The <label> wraps a hidden file input, so
          tapping it opens the file picker; on phones that offers the camera
          or the photo library. has-focus-visible shows the keyboard focus
          ring on the label, since the input itself is invisible. */}
      <div className="-mt-1 flex gap-4">
        <label
          className={`relative flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-700 ${savingPhoto ? 'pointer-events-none text-ink-soft' : ''}`}
        >
          {savingPhoto ? 'Saving photo…' : photo ? 'Change photo' : 'Add photo'}
          <input type="file" accept="image/*" onChange={choosePhoto} disabled={savingPhoto} className="sr-only" />
        </label>
        {photo && !savingPhoto && (
          <button type="button" onClick={removePhoto} className="flex min-h-11 items-center text-sm font-semibold text-ink-soft underline underline-offset-4">
            Remove photo
          </button>
        )}
      </div>

      <div className="flex flex-col items-start gap-2">
        <h1 tabIndex={-1} className="text-[28px] leading-[1.15] font-extrabold text-ink">
          {piece.name}
        </h1>
        <p className={`flex h-[30px] items-center rounded-[15px] px-3 text-sm font-bold ${HEAT[level].bg} ${HEAT[level].text}`}>
          {status}
        </p>
      </div>

      {/* <dl> pairs each label with its value for screen readers. */}
      <dl className="flex gap-2 leading-[1.4]">
        <div className="surface flex flex-1 flex-col gap-0.5 rounded-[14px] p-3">
          <dt className="text-[14px] text-ink-soft">Last worn</dt>
          <dd className="text-[18px] font-bold text-ink">{last ? formatDotDate(last) : 'Not yet'}</dd>
        </div>
        <div className="surface flex flex-1 flex-col gap-0.5 rounded-[14px] p-3">
          <dt className="text-[14px] text-ink-soft">Times worn</dt>
          <dd className="text-[18px] font-bold text-ink">{timesLabel}</dd>
        </div>
        {piece.boughtOn && (
          <div className="surface flex flex-1 flex-col gap-0.5 rounded-[14px] p-3">
            <dt className="text-[14px] text-ink-soft">Bought</dt>
            <dd className="text-[18px] font-bold text-ink">{formatDotDate(piece.boughtOn)}</dd>
          </div>
        )}
      </dl>

      <section aria-labelledby="goes-with" className="flex flex-col gap-2">
        <h2 id="goes-with" className="text-[16px] leading-[1.4] font-bold text-ink">
          Goes with what you wear most
        </h2>
        {partners.length > 0 ? (
          <ul className="flex gap-2">
            {partners.map((p) => (
              <li key={p.id} className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex h-[100px] items-center justify-center overflow-hidden rounded-xl bg-fog">
                  <PieceIcon pieceId={p.id} category={p.category} iconSize={44} />
                </div>
                <span className="text-[14px] leading-[1.4] text-ink">{p.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Log a few more outfits to see what it pairs with.</p>
        )}
      </section>

      <div className="flex-1" />

      {/* role="status" announces the result of each button to screen readers. */}
      <p role="status" className="text-center text-sm font-medium text-ink-soft">
        {message}
      </p>

      <div className="flex flex-col gap-2">
        <button type="button" onClick={togglePlan} className={`${onboardingPrimary} gap-2`}>
          <img src={calendarIcon} width={20} height={20} alt="" />
          {planned ? 'Planned for this week (undo)' : 'Wear it this week'}
        </button>
        <button
          type="button"
          onClick={wearToday}
          disabled={wornToday}
          className={`${softButton} gap-2 disabled:text-ink-soft disabled:hover:bg-white`}
        >
          <img src={checkIcon} width={20} height={20} alt="" />
          {wornToday ? 'Worn today' : 'Mark as worn today'}
        </button>
        {/* The less common actions, as two quiet text links instead of more
            full-width buttons. */}
        <div className="flex items-center justify-center gap-6">
          {/* An external link: target="_blank" opens a new tab, and
              rel="noopener noreferrer" stops that site from controlling this tab. */}
          <a
            href="https://poshmark.com/sell"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center text-[15px] font-semibold text-ink-soft underline underline-offset-4"
          >
            Sell on Poshmark
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <button
            type="button"
            onClick={() => openConfirmDialog(confirmRef)}
            className="flex min-h-11 items-center text-[15px] font-semibold text-ink-soft underline underline-offset-4"
          >
            Remove
          </button>
        </div>
      </div>

      <ConfirmDialog
        dialogRef={confirmRef}
        title={`Remove ${piece.name}?`}
        message="It will be removed from your closet and from every outfit it was logged in. This can’t be undone."
        confirmLabel="Remove piece"
        onConfirm={remove}
      />
    </div>
  )
}
