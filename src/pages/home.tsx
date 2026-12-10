import { CameraIcon, CheckIcon, ListIcon, PenLineIcon, RefrigeratorIcon, SettingsIcon, TriangleAlertIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { DaysLeft } from '@/components/days-left'
import { FridgeView } from '@/components/fridge-view'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { daysBetween, formatDate, todayISO } from '@/lib/dates'
import { toastRemoved } from '@/lib/remove-with-undo'
import { useStore } from '@/lib/store'
import { LOCATION_LABEL, type FoodItem, type Location } from '@/lib/types'

type Filter = 'all' | Location
const FILTERS: [Filter, string][] = [['all', '全部'], ['fridge', '冷藏'], ['freezer', '冷凍'], ['pantry', '常溫']]
// 冰箱模式一次看一個存放位置，沒有「全部」
const PLACES = FILTERS.filter(([key]) => key !== 'all') as [Location, string][]

export function HomePage() {
  const { items, remove, restore, view, setView } = useStore()
  const fridgeMode = view === 'fridge'
  const [params, setParams] = useSearchParams()
  const today = todayISO()

  const at = params.get('at')
  const filter: Filter = FILTERS.some(([key]) => key === at) ? (at as Filter) : 'all'
  const setFilter = (f: Filter) => setParams(f === 'all' ? {} : { at: f }, { replace: true })
  const place: Location = filter === 'all' ? 'fridge' : filter

  const sorted = [...items].sort((a, b) => a.expiry.localeCompare(b.expiry) || a.name.localeCompare(b.name))
  const list = sorted.filter((it) => filter === 'all' || it.location === filter)
  const urgent = sorted.filter((it) => daysBetween(today, it.expiry) <= 3)

  const finish = (item: FoodItem) => toastRemoved(remove(item.id, 'eaten'), restore)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">冰箱</h1>
          {items.length > 0 && <p className="text-sm text-muted-foreground tabular-nums">{items.length} 樣</p>}
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setView(fridgeMode ? 'list' : 'fridge')}
            aria-label={fridgeMode ? '改用清單顯示' : '改用冰箱顯示'}
          >
            {fridgeMode ? <ListIcon /> : <RefrigeratorIcon />}
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link to="/settings" aria-label="設定">
              <SettingsIcon />
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+6rem)]">
        {items.length === 0 ? (
          <Empty className="flex-1">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RefrigeratorIcon />
              </EmptyMedia>
              <EmptyTitle>還沒有食材</EmptyTitle>
              <EmptyDescription>拍一下包裝就能登記</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            {urgent.length > 0 && (
              <Alert variant="destructive">
                <TriangleAlertIcon />
                <AlertTitle className="tabular-nums">{urgent.length} 樣 3 天內到期</AlertTitle>
                <AlertDescription className="line-clamp-2">{urgent.map((it) => it.name).join('、')}</AlertDescription>
              </Alert>
            )}

            <ToggleGroup
              type="single"
              variant="outline"
              value={fridgeMode ? place : filter}
              onValueChange={(f) => f && setFilter(f as Filter)}
              aria-label="存放位置"
              className="w-full"
            >
              {(fridgeMode ? PLACES : FILTERS).map(([key, label]) => (
                <ToggleGroupItem key={key} value={key} className="flex-1">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>

            {fridgeMode ? (
              <FridgeView
                key={place}
                items={sorted.filter((it) => it.location === place)}
                location={place}
                today={today}
              />
            ) : list.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{LOCATION_LABEL[filter as Location]}沒有東西</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {list.map((item) => (
                  <FoodRow key={item.id} item={item} today={today} onFinish={() => finish(item)} />
                ))}
              </ItemGroup>
            )}
          </>
        )}
      </main>

      <footer className="fixed inset-x-0 bottom-0 flex gap-2 border-t bg-background/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur">
        <Button variant="outline" size="icon-lg" asChild>
          <Link to="/add" aria-label="手動新增">
            <PenLineIcon />
          </Link>
        </Button>
        <Button size="lg" className="flex-1" asChild>
          <Link to="/scan">
            <CameraIcon data-icon="inline-start" />
            拍照登記
          </Link>
        </Button>
      </footer>
    </div>
  )
}

function FoodRow({ item, today, onFinish }: { item: FoodItem; today: string; onFinish: () => void }) {
  const date = formatDate(item.expiry, today)
  return (
    <Item variant="outline" className="relative flex-nowrap has-[a:hover]:bg-muted/50">
      <ItemContent className="min-w-0">
        <ItemTitle className="w-full">
          <Link
            to={`/item/${item.id}`}
            className="truncate outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {item.name}
          </Link>
        </ItemTitle>
        <ItemDescription className="tabular-nums">
          {LOCATION_LABEL[item.location]} · {date}
          {item.dateSource === 'estimated' && ' · 推估'}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="relative">
        <DaysLeft days={daysBetween(today, item.expiry)} />
        <Button variant="outline" size="icon" className="rounded-full" onClick={onFinish} aria-label={`${item.name} 吃完了`}>
          <CheckIcon />
        </Button>
      </ItemActions>
    </Item>
  )
}
