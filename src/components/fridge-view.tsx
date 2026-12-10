import { useState } from 'react'
import { FoodSheet } from '@/components/food-sheet'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { DaysLeft } from '@/components/days-left'
import { daysBetween, daysLeftLabel, urgencyOf } from '@/lib/dates'
import { foodIcon } from '@/lib/food-icon'
import { COLS, layoutShelves } from '@/lib/shelves'
import { LOCATION_LABEL, type FoodItem, type Location } from '@/lib/types'
import { cn } from 'cn'

export function FridgeView({ items, location, today }: { items: FoodItem[]; location: Location; today: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const { shelves, hidden } = layoutShelves(items, location)
  const selected = items.find((it) => it.id === selectedId) ?? null

  const open = (item: FoodItem) => {
    setMoreOpen(false)
    setSelectedId(item.id)
  }

  return (
    <>
      <Cabinet location={location}>
        {shelves.map((row, r) => (
          <Shelf key={r} location={location}>
            {row.map((item, c) => (
              <FoodTile key={item.id} item={item} today={today} delay={(r * COLS + c) * 25} onOpen={() => open(item)} />
            ))}
            {r === shelves.length - 1 && hidden.length > 0 && (
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                className="flex w-1/4 min-w-0 shrink-0 flex-col items-center gap-1 rounded-xl pt-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label={`還有 ${hidden.length} 樣，查看全部`}
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-black/10 text-sm font-semibold tabular-nums dark:bg-white/15">
                  +{hidden.length}
                </span>
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">更多</span>
              </button>
            )}
          </Shelf>
        ))}
        {items.length === 0 && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
            {LOCATION_LABEL[location]}沒有東西
          </p>
        )}
      </Cabinet>

      <FoodSheet item={selected} today={today} onClose={() => setSelectedId(null)} />

      <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="tabular-nums">還有 {hidden.length} 樣</DrawerTitle>
          </DrawerHeader>
          <ul className="flex flex-col gap-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            {hidden.map((item) => (
              <li key={item.id}>
                <Button variant="ghost" className="h-12 w-full justify-start gap-3" onClick={() => open(item)}>
                  <span aria-hidden className="text-2xl">
                    {foodIcon(item.name, item.location)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{item.name}</span>
                  <DaysLeft days={daysBetween(today, item.expiry)} />
                </Button>
              </li>
            ))}
          </ul>
        </DrawerContent>
      </Drawer>
    </>
  )
}

function FoodTile({
  item,
  today,
  delay,
  onOpen,
}: {
  item: FoodItem
  today: string
  delay: number
  onOpen: () => void
}) {
  const days = daysBetween(today, item.expiry)
  const urgency = urgencyOf(days)
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${item.name}，${daysLeftLabel(days)}`}
      style={{ animationDelay: `${delay}ms` }}
      className="group relative flex w-1/4 min-w-0 shrink-0 animate-in flex-col items-center gap-1 rounded-xl pt-1 outline-none fill-mode-both fade-in slide-in-from-bottom-2 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        aria-hidden
        className="text-[2.5rem] leading-none drop-shadow-[0_6px_4px_rgb(0_0_0/0.28)] transition-transform group-active:scale-90"
      >
        {foodIcon(item.name, item.location)}
      </span>
      <span className="max-w-full truncate px-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
        {item.name}
      </span>
      {urgency !== 'ok' && (
        <span
          aria-hidden
          className={cn(
            'absolute -top-1 left-1/2 ml-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums ring-2 ring-white dark:ring-zinc-900',
            urgency === 'soon' ? 'bg-amber-400 text-amber-950' : 'bg-red-600 text-white',
          )}
        >
          {days < 0 ? '!' : days}
        </span>
      )}
    </button>
  )
}

function Cabinet({ location, children }: { location: Location; children: React.ReactNode }) {
  if (location === 'pantry') {
    // 常溫：木頭置物架，左右兩根立柱＋頂板
    return (
      <div className="relative px-3 pt-3">
        <div className="absolute inset-x-0 top-0 h-3 rounded-sm bg-[linear-gradient(180deg,#d8a56a,#a8743d)] shadow-[0_6px_10px_-6px_rgb(0_0_0/0.5)] dark:bg-[linear-gradient(180deg,#8a6038,#5c3d20)]" />
        <div className="absolute inset-y-0 left-0 w-3 rounded-sm bg-[linear-gradient(90deg,#c99459,#a06b36)] dark:bg-[linear-gradient(90deg,#7a5330,#523519)]" />
        <div className="absolute inset-y-0 right-0 w-3 rounded-sm bg-[linear-gradient(90deg,#a06b36,#c99459)] dark:bg-[linear-gradient(90deg,#523519,#7a5330)]" />
        <div className="relative min-h-80 bg-[linear-gradient(180deg,rgb(0_0_0/0.04),transparent)] dark:bg-[linear-gradient(180deg,rgb(255_255_255/0.03),transparent)]">
          {children}
        </div>
      </div>
    )
  }

  const freezer = location === 'freezer'
  return (
    // 冰箱外殼
    <div className="rounded-[2rem] bg-[linear-gradient(145deg,#fdfefe,#d6dde1)] p-2.5 shadow-[0_24px_40px_-16px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.9)] dark:bg-[linear-gradient(145deg,#454b51,#23272b)] dark:shadow-[0_24px_40px_-16px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.08)]">
      {/* 內部：背板漸層＋內陰影做出深度 */}
      <div
        className={cn(
          'relative min-h-80 overflow-hidden rounded-[1.5rem] pt-3 shadow-[inset_0_12px_28px_rgb(0_0_0/0.18),inset_0_-2px_8px_rgb(0_0_0/0.06)]',
          freezer
            ? 'bg-[linear-gradient(180deg,#eef6fc,#cbdff0)] dark:bg-[linear-gradient(180deg,#2a3744,#19222b)]'
            : 'bg-[linear-gradient(180deg,#f6fbfc,#d9e9ee)] dark:bg-[linear-gradient(180deg,#2f393d,#1c2326)]',
        )}
      >
        {/* 頂燈 */}
        <div className="absolute inset-x-10 top-0 h-1.5 rounded-b-full bg-white shadow-[0_0_28px_10px_rgb(255_255_255/0.75)] dark:bg-white/70 dark:shadow-[0_0_28px_8px_rgb(255_255_255/0.15)]" />
        {/* 左右側壁 */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/12 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/12 to-transparent" />
        {/* 冷凍庫的霜 */}
        {freezer && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/80 to-transparent dark:from-white/10" />
        )}
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}

const SHELF_PLATE: Record<Location, string> = {
  // 玻璃層板
  fridge:
    'h-2.5 rounded-[3px] border-t border-white bg-white/60 shadow-[0_8px_12px_-6px_rgb(0_0_0/0.3)] dark:border-white/30 dark:bg-white/10',
  // 金屬網架
  freezer:
    'h-1.5 rounded-full bg-[linear-gradient(180deg,#f3f7fa,#9fb1bf)] shadow-[0_6px_10px_-4px_rgb(0_0_0/0.35)] dark:bg-[linear-gradient(180deg,#8ea0ad,#4d5c67)]',
  // 木板
  pantry:
    'h-3.5 rounded-sm bg-[linear-gradient(180deg,#dcaa6f,#a8743d)] shadow-[0_10px_14px_-8px_rgb(0_0_0/0.5)] dark:bg-[linear-gradient(180deg,#8a6038,#5c3d20)]',
}

function Shelf({ location, children }: { location: Location; children: React.ReactNode }) {
  return (
    <div className="relative flex h-[6.75rem] items-end px-3 pb-3.5">
      {children}
      <div className={cn('pointer-events-none absolute inset-x-1.5 bottom-0', SHELF_PLATE[location])} />
    </div>
  )
}
