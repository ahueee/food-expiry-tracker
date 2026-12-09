import type { ISODate } from './dates';

export type Location = 'fridge' | 'freezer' | 'pantry';

export const LOCATION_LABEL: Record<Location, string> = {
  fridge: '冷藏',
  freezer: '冷凍',
  pantry: '常溫',
};

/** printed：包裝上讀到的日期；estimated：依品項推估（生鮮）；manual：手動輸入 */
export type DateSource = 'printed' | 'estimated' | 'manual';

export interface FoodItem {
  id: string;
  name: string;
  expiry: ISODate;
  dateSource: DateSource;
  location: Location;
  addedAt: ISODate;
}

export type RemovalReason = 'eaten' | 'discarded';

export interface RemovedItem extends FoodItem {
  removedAt: ISODate;
  reason: RemovalReason;
}
