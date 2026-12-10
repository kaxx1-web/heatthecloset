import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent, RefObject } from 'react'
import closeIcon from '../assets/figma/close.svg'
import { todayISO } from '../data/dates'
import { preparePhoto } from '../data/photos'
import { CATEGORIES } from '../data/types'
import type { Category, ISODate } from '../data/types'
import CategoryIcon from './CategoryIcon'
import SpellingSuggestions from './SpellingSuggestions'
import { onboardingPrimary } from './ui'

// A grey-filled button: no outline, and still visible on the white sheet.
const sheetSecondary =
  'flex h-[52px] w-full shrink-0 items-center justify-center rounded-[14px] bg-fog text-base font-bold text-ink hover:bg-[#e6e6e6]'

// Everything filled in on the sheet for one piece.
export type NewPiece = {
  name: string
  category: Category
  boughtOn: ISODate
  photo: Blob | null // already shrunk to a small square JPEG
  wornToday: boolean // only ever true when offerWornToday is set
}

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>
  // Names already in the closet: their words count as spelled correctly.
  existingNames: string[]
  onAdd: (piece: NewPiece) => void
  // Called whenever the sheet closes (after adding, or with ✕ / Esc), so
  // the screen can confirm everything that was added in one message.
  onClosed?: () => void
  // Show two buttons, "Add and log as worn" and "Just add it", instead of
  // one. Off where adding a piece already means you're wearing it (the
  // logging screens).
  offerWornToday?: boolean
}

// Opens the sheet and puts the cursor in the name field. (When a dialog
// opens, browsers focus its first control, which here is the close button.)
export function openAddPieceSheet(dialogRef: RefObject<HTMLDialogElement | null>) {
  dialogRef.current?.showModal()
  document.getElementById('add-piece-name')?.focus()
}

// Figma: "09 Add a new piece". A bottom sheet: a modal <dialog> pinned to
// the bottom of the screen (mt-auto mb-0), so it gets Esc-to-close, focus
// trapping and the dimmed backdrop for free.
//
// Adding a piece closes the sheet; the screen behind it confirms what
// happened. The one exception is "Save and add another piece I'm wearing":
// it logs this piece, clears the form and stays open, for logging a whole
// outfit of new pieces in one go. ✕ or Esc closes it.
export default function AddPieceSheet({ dialogRef, existingNames, onAdd, onClosed, offerWornToday = false }: Props) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState<Category>('Top')
  const [error, setError] = useState('')
  const [boughtOn, setBoughtOn] = useState('')
  const [dateError, setDateError] = useState('')
  // The chosen photo (optional), plus a temporary URL to preview it.
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [photoMessage, setPhotoMessage] = useState('')
  const [preparing, setPreparing] = useState(false)
  // Pieces logged as worn with "Save and add another" since it opened.
  const [logged, setLogged] = useState<string[]>([])
  const today = todayISO()
  const close = () => dialogRef.current?.close()

  // Free the preview URL once it's replaced or the sheet is reset.
  const photoUrl = photo?.url
  useEffect(() => {
    if (!photoUrl) return
    return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  // The file input's change event: shrink the photo before keeping it.
  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so picking the same file again still fires
    if (!file) return
    setPreparing(true)
    setPhotoMessage('')
    try {
      const blob = await preparePhoto(file)
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch {
      setPhotoMessage('That file couldn’t be opened as a photo. Try a JPEG or PNG.')
    } finally {
      setPreparing(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nameError = name.trim() === '' ? 'Give this piece a name.' : ''
    const boughtError =
      boughtOn === '' ? 'Add the date you bought it.' : boughtOn > today ? 'That date hasn’t happened yet.' : ''
    setError(nameError)
    setDateError(boughtError)
    // Focus the first field that needs fixing.
    if (nameError || boughtError) {
      document.getElementById(nameError ? 'add-piece-name' : 'add-piece-bought')?.focus()
      return
    }
    // Which submit button was pressed: "another", "worn" or "add".
    // (Pressing Enter in a field counts as the first one, "another", which
    // keeps the sheet open, so nothing closes by surprise.)
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const action = submitter instanceof HTMLButtonElement ? submitter.value : 'add'
    const wornToday = offerWornToday && (action === 'worn' || action === 'another')
    onAdd({
      name: name.trim(),
      category,
      boughtOn,
      photo: photo?.blob ?? null,
      wornToday,
    })
    if (offerWornToday && action === 'another') {
      // Stay open for the next piece. The category carries over; the
      // name, photo and date bought are per piece, so they clear.
      setLogged((current) => [...current, name.trim()])
      setName('')
      setBoughtOn('')
      setPhoto(null)
      setPhotoMessage('')
      document.getElementById('add-piece-name')?.focus()
      return
    }
    close() // handleClose (below) then clears the form
  }

  // Start fresh next time it opens.
  function handleClose() {
    setError('')
    setName('')
    setBoughtOn('')
    setDateError('')
    setPhoto(null)
    setPhotoMessage('')
    setLogged([])
    onClosed?.()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-piece-title"
      onClose={handleClose}
      data-sheet
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl bg-white px-5 pt-3 pb-7 text-ink"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {/* The grab handle is only a visual cue. */}
        <div aria-hidden="true" className="flex justify-center">
          <span className="h-[5px] w-10 rounded-[3px] bg-[#d0d0d0]" />
        </div>

        <div className="flex items-center">
          <h2 id="add-piece-title" className="flex-1 text-[23px] leading-[1.4] font-extrabold">
            Add a new piece
          </h2>
          <button
            type="button"
            onClick={close}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-fog"
          >
            <img src={closeIcon} width={20} height={20} alt="" />
            <span className="sr-only">Close</span>
          </button>
        </div>

        {/* What's been logged so far with "Save and add another".
            role="status" announces each new piece without moving focus. */}
        <div role="status" className={logged.length === 0 ? 'sr-only' : 'flex flex-col gap-1.5'}>
          {logged.length > 0 && (
            <>
              <p className="text-sm leading-[1.4] font-semibold">Logged as worn today</p>
              <ul className="flex flex-wrap gap-1.5">
                {logged.map((n, i) => (
                  <li key={i} className="flex h-8 items-center gap-1 rounded-2xl bg-peach px-3 text-sm font-semibold">
                    <span aria-hidden="true">✓</span> {n}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Photo (optional). Without one, the tile shows a drawn icon for
            the chosen category, not a stock photo guessed from the name. */}
        <div className="flex items-center gap-3">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-fog">
            {photo ? (
              <img src={photo.url} width={80} height={80} alt="Your photo of this piece" className="size-full object-cover" />
            ) : (
              <span className="text-ink-soft">
                <CategoryIcon category={category} size={44} />
              </span>
            )}
          </div>
          <div className="flex flex-1 flex-col items-start">
            {/* The label works as the button: tapping it opens the camera or
                photo library. has-focus-visible shows the keyboard focus
                of the hidden input on the label. */}
            <label
              className={`relative flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-700 ${preparing ? 'pointer-events-none text-ink-soft' : ''}`}
            >
              {preparing ? 'Adding photo…' : photo ? 'Change photo' : 'Add a photo (optional)'}
              <input
                type="file"
                accept="image/*"
                onChange={choosePhoto}
                disabled={preparing}
                aria-describedby="add-piece-photo-message"
                className="sr-only"
              />
            </label>
            {photo && !preparing && (
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="flex min-h-11 items-center text-sm font-semibold text-ink-soft underline underline-offset-4"
              >
                Remove photo
              </button>
            )}
            <p id="add-piece-photo-message" role="alert" className="text-sm font-medium text-red-700">
              {photoMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="add-piece-name" className="text-sm leading-[1.4] font-semibold">
            Name
          </label>
          <input
            id="add-piece-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="e.g. Suede sneakers"
            maxLength={60}
            required
            enterKeyHint="done"
            spellCheck
            aria-invalid={error ? true : undefined}
            aria-describedby="add-piece-error add-piece-suggestions"
            className="h-12 rounded-xl border-[1.5px] border-[#d6d6d6] px-3.5 text-base font-medium placeholder:font-normal placeholder:text-stone-500"
          />
          <SpellingSuggestions
            id="add-piece-suggestions"
            value={name}
            myNames={existingNames}
            onPick={(suggestion) => {
              setName(suggestion)
              document.getElementById('add-piece-name')?.focus() // keep typing
            }}
          />
          <p id="add-piece-error" role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        </div>

        {/* A native date picker; max stops dates in the future. */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="add-piece-bought" className="text-sm leading-[1.4] font-semibold">
            Date bought
          </label>
          <input
            id="add-piece-bought"
            type="date"
            value={boughtOn}
            max={today}
            required
            onChange={(e) => {
              setBoughtOn(e.target.value)
              setDateError('')
            }}
            aria-invalid={dateError ? true : undefined}
            aria-describedby="add-piece-bought-error"
            className="h-12 w-full rounded-xl border-[1.5px] border-[#d6d6d6] bg-white px-3.5 text-base font-medium"
          />
          <p id="add-piece-bought-error" role="alert" className="text-sm font-medium text-red-700">
            {dateError}
          </p>
        </div>

        {/* Category chips are real radio buttons (pick exactly one), styled
            as pills. has-checked: fills the pill when its radio is selected. */}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm leading-[1.4] font-semibold">Category</legend>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <label
                key={c}
                className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[20px] border-[1.5px] border-[#c8c8c8] bg-white px-3.5 text-sm font-semibold text-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-700"
              >
                <input
                  type="radio"
                  name="add-piece-category"
                  value={c}
                  checked={category === c}
                  onChange={() => setCategory(c)}
                  className="sr-only"
                />
                <CategoryIcon category={c} size={18} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Several submit buttons: the one pressed decides whether the
            piece is also logged as worn today, and whether the sheet stays
            open for another piece. */}
        <div className="flex flex-col gap-2.5">
          {offerWornToday ? (
            <>
              <button
                type="submit"
                name="action"
                value="another"
                className="-mb-2 flex min-h-11 items-center justify-center gap-1.5 text-[15px] font-semibold text-ink-soft underline underline-offset-4"
              >
                <span aria-hidden="true">+</span> Save and add another piece I’m wearing
              </button>
              <button type="submit" name="action" value="worn" className={onboardingPrimary}>
                Add and log as worn today
              </button>
              <button type="submit" name="action" value="add" className={sheetSecondary}>
                Just add it to my closet
              </button>
            </>
          ) : (
            <button type="submit" className={onboardingPrimary}>
              Add piece
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
