import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { FoodItem, RemovedItem } from './types';

const ITEMS = 'items.v1';
const REMOVED = 'removed.v1';
const API_KEY = 'anthropic_api_key';

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const loadItems = () => readJSON<FoodItem[]>(ITEMS, []);
export const saveItems = (items: FoodItem[]) => AsyncStorage.setItem(ITEMS, JSON.stringify(items));
export const loadRemoved = () => readJSON<RemovedItem[]>(REMOVED, []);
export const saveRemoved = (items: RemovedItem[]) =>
  AsyncStorage.setItem(REMOVED, JSON.stringify(items.slice(-500)));

// 金鑰在手機上存進 Keychain；網頁預覽沒有 Keychain，退回本機儲存。
export async function loadApiKey(): Promise<string> {
  if (Platform.OS === 'web') return (await AsyncStorage.getItem(API_KEY)) ?? '';
  return (await SecureStore.getItemAsync(API_KEY)) ?? '';
}

export async function saveApiKey(key: string): Promise<void> {
  const v = key.trim();
  if (Platform.OS === 'web') {
    if (v) await AsyncStorage.setItem(API_KEY, v);
    else await AsyncStorage.removeItem(API_KEY);
    return;
  }
  if (v) await SecureStore.setItemAsync(API_KEY, v);
  else await SecureStore.deleteItemAsync(API_KEY);
}
