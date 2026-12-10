// Shared Tailwind class strings, so buttons look the same everywhere.
// min-h-12 = 48px, a comfortable tap target on phones.

export const secondaryButton =
  'inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-ink px-5 font-semibold text-ink hover:bg-ink/10'

// Buttons matching the Figma wireframes (52px tall, 14px radius).
export const onboardingPrimary =
  'flex h-[52px] w-full shrink-0 items-center justify-center rounded-[14px] bg-ink text-base font-bold text-white hover:bg-stone-700'

// Smaller versions for the sign-up buttons on the welcome screen
// (46px tall, 15px text), so that screen feels less oversized.
export const signupPrimary =
  'flex h-[46px] w-full shrink-0 items-center justify-center rounded-xl bg-ink text-[15px] font-bold text-white hover:bg-stone-700'

export const signupOutline =
  'flex h-[46px] w-full shrink-0 items-center justify-center rounded-xl border-[1.5px] border-ink bg-white text-[15px] font-bold text-ink hover:bg-fog'

export const onboardingOutline =
  'flex h-[52px] w-full shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-ink bg-white text-base font-bold text-ink hover:bg-fog'

// The same shape with no outline: a white fill on the app's cream page.
// Used where a black outline felt too heavy (the item page).
export const softButton =
  'flex h-[52px] w-full shrink-0 items-center justify-center rounded-[14px] bg-white text-base font-bold text-ink hover:bg-fog'
