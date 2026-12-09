import { useState } from 'react'
import { ItemForm, type FormValue } from '@/components/item-form'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { useGoBack } from '@/hooks/use-go-back'
import { useStore } from '@/lib/store'

export function AddItemPage() {
  const goBack = useGoBack()
  const { add } = useStore()
  const [value, setValue] = useState<FormValue>({ name: '', expiry: null, location: 'fridge' })
  const valid = !!value.name.trim() && !!value.expiry

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid || !value.expiry) return
    add({ name: value.name.trim(), expiry: value.expiry, location: value.location, dateSource: 'manual' })
    goBack()
  }

  return (
    <>
      <PageHeader title="新增" />
      <form onSubmit={save} className="flex flex-col gap-6 p-5">
        <ItemForm value={value} onChange={setValue} autoFocus="name" />
        <Button type="submit" size="lg" disabled={!valid}>
          加入
        </Button>
      </form>
    </>
  )
}
