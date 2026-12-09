import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { todayISO } from './dates'
import { loadApiKey, loadItems, loadRemoved, saveApiKey, saveItems, saveRemoved } from './storage'
import type { FoodItem, RemovalReason, RemovedItem } from './types'

interface Store {
  items: FoodItem[]
  apiKey: string
  setApiKey: (key: string) => void
  add: (item: Omit<FoodItem, 'id' | 'addedAt'>) => FoodItem
  update: (id: string, patch: Partial<Omit<FoodItem, 'id'>>) => void
  /** 移除並回傳紀錄，交給 restore 復原 */
  remove: (id: string, reason: RemovalReason) => RemovedItem | null
  restore: (record: RemovedItem) => void
}

const StoreContext = createContext<Store | null>(null)

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export function StoreProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(loadItems)
  const [removed, setRemoved] = useState(loadRemoved)
  const [apiKey, setKey] = useState(loadApiKey)

  useEffect(() => saveItems(items), [items])
  useEffect(() => saveRemoved(removed), [removed])

  const add = useCallback<Store['add']>((data) => {
    const item: FoodItem = { ...data, id: newId(), addedAt: todayISO() }
    setItems((prev) => [...prev, item])
    return item
  }, [])

  const update = useCallback<Store['update']>((id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }, [])

  const remove = useCallback<Store['remove']>(
    (id, reason) => {
      const target = items.find((it) => it.id === id)
      if (!target) return null
      const record: RemovedItem = { ...target, reason, removedAt: todayISO() }
      setItems((prev) => prev.filter((it) => it.id !== id))
      setRemoved((prev) => [...prev, record])
      return record
    },
    [items],
  )

  const restore = useCallback<Store['restore']>((record) => {
    const { reason: _reason, removedAt: _removedAt, ...item } = record
    setItems((prev) => (prev.some((it) => it.id === item.id) ? prev : [...prev, item]))
    setRemoved((prev) => prev.filter((r) => r !== record))
  }, [])

  const setApiKey = useCallback((key: string) => {
    const v = key.trim()
    saveApiKey(v)
    setKey(v)
  }, [])

  const value = useMemo(
    () => ({ items, apiKey, setApiKey, add, update, remove, restore }),
    [items, apiKey, setApiKey, add, update, remove, restore],
  )
  return <StoreContext value={value}>{children}</StoreContext>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreProvider missing')
  return store
}
