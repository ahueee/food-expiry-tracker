import { CalendarPlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ItemForm, type FormValue } from '@/components/item-form'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { useGoBack } from '@/hooks/use-go-back'
import { openInCalendar } from '@/lib/calendar'
import { toastRemoved } from '@/lib/remove-with-undo'
import { useStore } from '@/lib/store'
import type { FoodItem, RemovalReason } from '@/lib/types'

const SOURCE_NOTE = { estimated: '推估', printed: '包裝上的日期', manual: null } as const

export function EditItemPage() {
  const { id } = useParams()
  const { items } = useStore()
  const item = items.find((it) => it.id === id)

  if (!item) {
    return (
      <>
        <PageHeader title="編輯" />
        <Empty>
          <EmptyHeader>
            <EmptyTitle>找不到這樣食材</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" asChild>
              <Link to="/">回清單</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </>
    )
  }
  return <EditForm key={item.id} item={item} />
}

function EditForm({ item }: { item: FoodItem }) {
  const goBack = useGoBack()
  const { update, remove, restore } = useStore()
  const [value, setValue] = useState<FormValue>({ name: item.name, expiry: item.expiry, location: item.location })

  const dirty = value.name !== item.name || value.expiry !== item.expiry || value.location !== item.location
  const valid = !!value.name.trim() && !!value.expiry

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid || !value.expiry) return
    update(item.id, {
      name: value.name.trim(),
      expiry: value.expiry,
      location: value.location,
      dateSource: value.expiry !== item.expiry ? 'manual' : item.dateSource,
    })
    goBack()
  }

  const finish = (reason: RemovalReason) => {
    toastRemoved(remove(item.id, reason), restore)
    goBack()
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="編輯" />
      <form onSubmit={save} className="flex flex-1 flex-col gap-6 p-5">
        <ItemForm value={value} onChange={setValue} dateNote={value.expiry === item.expiry ? SOURCE_NOTE[item.dateSource] : null} />
        {dirty ? (
          <Button type="submit" size="lg" disabled={!valid}>
            儲存
          </Button>
        ) : (
          <Button type="button" variant="outline" size="lg" onClick={() => openInCalendar(item)}>
            <CalendarPlusIcon data-icon="inline-start" />
            加到行事曆
          </Button>
        )}
      </form>
      <footer className="flex gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <Button variant="secondary" size="lg" className="flex-1" onClick={() => finish('eaten')}>
          吃完了
        </Button>
        <Button variant="destructive" size="lg" className="flex-1" onClick={() => finish('discarded')}>
          丟掉了
        </Button>
      </footer>
    </div>
  )
}
