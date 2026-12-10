import { useEffect } from 'react'

// A short confirmation that floats above the tab bar, e.g. "Added White tee
// and logged it as worn today." It disappears after a few seconds.
//
// The role="status" box is always on the page, even when empty: screen
// readers only announce changes to a live region that already exists, so
// adding it together with its text could be missed.
export default function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onDone, 4000)
    return () => clearTimeout(timer)
  }, [message, onDone])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-20 mx-auto flex max-w-[440px] justify-center px-5">
      <p
        role="status"
        className={message ? 'flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm leading-[1.4] font-semibold text-white' : 'sr-only'}
      >
        {message && (
          <span aria-hidden="true" className="text-base">
            ✓
          </span>
        )}
        {message}
      </p>
    </div>
  )
}
