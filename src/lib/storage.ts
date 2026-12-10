import type { FoodItem, RemovedItem } from './types'

const ITEMS = 'items.v1'
const REMOVED = 'removed.v1'
const API_KEY = 'anthropic_api_key'
const VIEW = 'view.v1'

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const loadItems = () => readJSON<FoodItem[]>(ITEMS, [])
export const saveItems = (items: FoodItem[]) => localStorage.setItem(ITEMS, JSON.stringify(items))
export const loadRemoved = () => readJSON<RemovedItem[]>(REMOVED, [])
export const saveRemoved = (items: RemovedItem[]) =>
  localStorage.setItem(REMOVED, JSON.stringify(items.slice(-500)))

export const loadApiKey = () => localStorage.getItem(API_KEY) ?? ''
export function saveApiKey(key: string) {
  if (key) localStorage.setItem(API_KEY, key)
  else localStorage.removeItem(API_KEY)
}

export type HomeView = 'list' | 'fridge'
export const loadView = (): HomeView => (localStorage.getItem(VIEW) === 'fridge' ? 'fridge' : 'list')
export const saveView = (view: HomeView) => localStorage.setItem(VIEW, view)
