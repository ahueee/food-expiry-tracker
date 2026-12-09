import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { todayISO } from './dates';
import { syncReminders } from './notifications';
import { loadApiKey, loadItems, loadRemoved, saveApiKey, saveItems, saveRemoved } from './storage';
import type { FoodItem, RemovalReason, RemovedItem } from './types';

interface Store {
  ready: boolean;
  items: FoodItem[];
  apiKey: string;
  setApiKey: (key: string) => Promise<void>;
  add: (item: Omit<FoodItem, 'id' | 'addedAt'>) => FoodItem;
  update: (id: string, patch: Partial<Omit<FoodItem, 'id'>>) => void;
  remove: (id: string, reason: RemovalReason) => void;
  undoRemove: () => void;
  lastRemoved: RemovedItem | null;
}

const Ctx = createContext<Store | null>(null);

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [removed, setRemoved] = useState<RemovedItem[]>([]);
  const [lastRemoved, setLastRemoved] = useState<RemovedItem | null>(null);
  const [apiKey, setKey] = useState('');
  const loaded = useRef(false);

  useEffect(() => {
    Promise.all([loadItems(), loadRemoved(), loadApiKey()]).then(([i, r, k]) => {
      setItems(i);
      setRemoved(r);
      setKey(k);
      loaded.current = true;
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    saveItems(items);
    syncReminders(items);
  }, [items]);

  useEffect(() => {
    if (loaded.current) saveRemoved(removed);
  }, [removed]);

  const add = useCallback<Store['add']>((data) => {
    const item: FoodItem = { ...data, id: newId(), addedAt: todayISO() };
    setItems((prev) => [...prev, item]);
    return item;
  }, []);

  const update = useCallback<Store['update']>((id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const itemsRef = useRef(items);
  const lastRemovedRef = useRef(lastRemoved);
  useEffect(() => {
    itemsRef.current = items;
    lastRemovedRef.current = lastRemoved;
  }, [items, lastRemoved]);

  const remove = useCallback<Store['remove']>((id, reason) => {
    const target = itemsRef.current.find((it) => it.id === id);
    if (!target) return;
    const record: RemovedItem = { ...target, reason, removedAt: todayISO() };
    setItems((prev) => prev.filter((it) => it.id !== id));
    setRemoved((r) => [...r, record]);
    setLastRemoved(record);
  }, []);

  const undoRemove = useCallback(() => {
    const last = lastRemovedRef.current;
    if (!last) return;
    const { reason: _r, removedAt: _d, ...item } = last;
    setItems((prev) => (prev.some((it) => it.id === item.id) ? prev : [...prev, item]));
    setRemoved((r) => r.filter((x) => x !== last));
    setLastRemoved(null);
  }, []);

  const setApiKey = useCallback(async (key: string) => {
    await saveApiKey(key);
    setKey(key.trim());
  }, []);

  const value = useMemo(
    () => ({ ready, items, apiKey, setApiKey, add, update, remove, undoRemove, lastRemoved }),
    [ready, items, apiKey, setApiKey, add, update, remove, undoRemove, lastRemoved],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
