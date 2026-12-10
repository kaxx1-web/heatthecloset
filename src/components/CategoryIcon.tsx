import type { Category } from '../data/types'

// Simple line drawings, one per category, in the same style as the app's
// other icons (rounded 1.6px strokes on a 24px grid). They use
// currentColor, so they take the text color of whatever they sit in.
// Decorative only (aria-hidden): the category is always named nearby.
const PATHS: Record<Category, string[]> = {
  // A tee
  Top: ['M8 3.5 4 5.5 2.5 9.5l3 1.5 1-1.5v11h11v-11l1 1.5 3-1.5-1.5-4-4-2c-.5 1.5-2 2.5-4 2.5s-3.5-1-4-2.5Z'],
  // A knit sweater: long sleeves, ribbed collar, cuffs and hem
  Sweater: [
    'M9 3.5 5 5 2.5 15.5l2.8.8L7.5 9v11.5h9V9l2.2 7.3 2.8-.8L19 5l-4-1.5c-.6 1.2-1.6 1.8-3 1.8s-2.4-.6-3-1.8Z',
    'M7.5 18.5h9',
    'M2.9 14l2.8.8',
    'M21.1 14l-2.8.8',
  ],
  // Trousers with a waistband
  Bottom: ['M6.5 3h11L19 21h-5l-2-11-2 11H5L6.5 3Z', 'M6.3 6.5h11.4'],
  // A strappy dress with a waist seam
  Dress: ['M9 3v3l-1.5 3.5 2 2L5 21h14l-4.5-9.5 2-2L15 6V3', 'M9.5 11.5h5', 'M9 6c1.5 1 4.5 1 6 0'],
  // A coat with lapels and a front opening
  Outerwear: [
    'M8.5 3.5 4.5 5.5 3.5 19.5h3l.5-9V21h10V10.5l.5 9h3l-1-14-4-2',
    'M8.5 3.5 12 9l3.5-5.5',
    'M12 9v12',
  ],
  // A sneaker with laces and a sole
  Shoes: [
    'M3 17V10c0-.6.4-1 1-1h2.5c.5 0 .9.3 1 .8.4 1.8 1.6 2.7 3.5 2.7l3 .5 5.5 1.8c1.4.5 2.5 1.6 2.5 3.2v1H3.5A.5.5 0 0 1 3 17.5Z',
    'M3 16h18',
    'M10.5 12l1-2',
    'M13.5 12.5l1-2',
  ],
  // A handbag
  Bag: ['M5 9h14l-1.2 11H6.2L5 9Z', 'M9 9V7a3 3 0 0 1 6 0v2'],
  // Sunglasses
  Eyewear: [
    'M3.5 13a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0Z',
    'M13.5 13a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0Z',
    'M10.5 12.5c1-.7 2-.7 3 0',
    'M3.8 11.5 2.5 9',
    'M20.2 11.5 21.5 9',
  ],
  // A wristwatch: round face with hands, and a strap
  Accessory: [
    'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0Z',
    'M12 9.5V12l1.5 1.5',
    'M9 7.8 9.6 3h4.8l.6 4.8',
    'M9 16.2l.6 4.8h4.8l.6-4.8',
  ],
}

export default function CategoryIcon({ category, size = 24 }: { category: Category; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[category].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
