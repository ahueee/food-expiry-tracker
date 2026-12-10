import { PencilIcon } from 'lucide-react'
import { Link } from 'react-router'
import { DaysLeft } from '@/components/days-left'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { daysBetween, formatDate } from '@/lib/dates'
import { foodIcon } from '@/lib/food-icon'
import { toastRemoved } from '@/lib/remove-with-undo'
import { useStore } from '@/lib/store'
import { LOCATION_LABEL, type FoodItem, type RemovalReason } from '@/lib/types'

/** 冰箱模式點食物後，從下方滑出的詳情卡 */
export function FoodSheet({
  item,
  today,
  onClose,
}: {
  item: FoodItem | null
  today: string
  onClose: () => void
}) {
  const { remove, restore } = useStore()

  const done = (reason: RemovalReason) => {
    if (!item) return
    toastRemoved(remove(item.id, reason), restore)
    onClose()
  }

  return (
    <Drawer open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent>
        {item && (
          <>
            <DrawerHeader className="items-center gap-2">
              <span aria-hidden className="text-6xl leading-none drop-shadow-[0_8px_6px_rgb(0_0_0/0.2)]">
                {foodIcon(item.name, item.location)}
              </span>
              <DrawerTitle className="text-lg text-balance break-words">{item.name}</DrawerTitle>
              <DrawerDescription className="tabular-nums">
                {LOCATION_LABEL[item.location]} · {formatDate(item.expiry, today)}
                {item.dateSource === 'estimated' && ' · 推估'}
              </DrawerDescription>
              <DaysLeft days={daysBetween(today, item.expiry)} />
            </DrawerHeader>
            <DrawerFooter className="pb-[calc(env(safe-area-inset-bottom)+1rem)]">
              <Button size="lg" onClick={() => done('eaten')}>
                吃完了
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" size="lg" className="flex-1" asChild>
                  <Link to={`/item/${item.id}`}>
                    <PencilIcon data-icon="inline-start" />
                    編輯
                  </Link>
                </Button>
                <Button variant="destructive" size="lg" className="flex-1" onClick={() => done('discarded')}>
                  丟掉了
                </Button>
              </div>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  )
}
