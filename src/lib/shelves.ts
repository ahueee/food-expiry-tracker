import type { Location } from './types'

export const COLS = 4
const MAX_ROWS = 5
const MIN_ROWS: Record<Location, number> = { fridge: 4, freezer: 3, pantry: 3 }

/** 依到期日由近到遠，從最上層、最左邊開始擺；放不下的收成「+N」 */
export function layoutShelves<T>(items: T[], location: Location) {
  const rows = Math.min(MAX_ROWS, Math.max(MIN_ROWS[location], Math.ceil(items.length / COLS)))
  const capacity = rows * COLS
  const overflow = items.length > capacity
  const shown = overflow ? items.slice(0, capacity - 1) : items
  const hidden = overflow ? items.slice(capacity - 1) : []
  const shelves = Array.from({ length: rows }, (_, r) => shown.slice(r * COLS, (r + 1) * COLS))
  return { shelves, hidden }
}
