import type { Category } from '../data/types'
import CategoryIcon from './CategoryIcon'
import { usePiecePhoto } from './piecePhotos'

// A piece's picture inside a tile: its own photo if you've added one,
// filling the whole tile; otherwise the drawn icon for its category.
// (Unlike GarmentIcon, it never falls back to a stock photo.) The tile
// around it needs overflow-hidden so the photo follows its rounded corners.
// alt="": the piece's name is always shown next to it.
export default function PieceIcon({
  pieceId,
  category,
  iconSize,
}: {
  pieceId: string
  category: Category
  iconSize: number
}) {
  const photo = usePiecePhoto(pieceId)
  if (photo) return <img src={photo} alt="" decoding="async" className="size-full object-cover" />
  return (
    <span className="text-ink-soft">
      <CategoryIcon category={category} size={iconSize} />
    </span>
  )
}
