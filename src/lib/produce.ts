import { addDays, type ISODate } from './dates';
import type { Location } from './types';

/**
 * 常見生鮮的保存天數（整顆、未清洗、一般家用冰箱）。取偏保守的數字：寧可早點提醒，也不要放到壞。
 * 參考：食藥署與農委會的蔬果保存建議、USDA FoodKeeper。
 */
export interface ProduceInfo {
  name: string;
  fridge?: number;
  pantry?: number;
  freezer?: number;
  /** 建議存放位置 */
  best: Location;
}

export const PRODUCE = {
  leafy_greens: { name: '葉菜', fridge: 4, pantry: 1, best: 'fridge' },
  water_spinach: { name: '空心菜', fridge: 3, pantry: 1, best: 'fridge' },
  cabbage: { name: '高麗菜', fridge: 14, pantry: 5, best: 'fridge' },
  napa_cabbage: { name: '大白菜', fridge: 14, pantry: 5, best: 'fridge' },
  broccoli: { name: '花椰菜', fridge: 5, pantry: 2, best: 'fridge' },
  celery: { name: '芹菜', fridge: 7, pantry: 2, best: 'fridge' },
  scallion: { name: '蔥', fridge: 7, pantry: 2, best: 'fridge' },
  chives: { name: '韭菜', fridge: 3, pantry: 1, best: 'fridge' },
  herbs: { name: '香菜、九層塔', fridge: 4, pantry: 1, best: 'fridge' },
  bean_sprouts: { name: '豆芽菜', fridge: 2, best: 'fridge' },
  cucumber: { name: '小黃瓜', fridge: 7, pantry: 3, best: 'fridge' },
  eggplant: { name: '茄子', fridge: 5, pantry: 3, best: 'fridge' },
  tomato: { name: '番茄', fridge: 7, pantry: 4, best: 'fridge' },
  bell_pepper: { name: '青椒、甜椒', fridge: 10, pantry: 3, best: 'fridge' },
  loofah: { name: '絲瓜', fridge: 5, pantry: 3, best: 'fridge' },
  bitter_melon: { name: '苦瓜', fridge: 5, pantry: 2, best: 'fridge' },
  pumpkin: { name: '南瓜（整顆）', fridge: 30, pantry: 60, best: 'pantry' },
  winter_melon: { name: '冬瓜', fridge: 7, pantry: 30, best: 'pantry' },
  corn: { name: '玉米', fridge: 3, pantry: 1, freezer: 90, best: 'fridge' },
  green_beans: { name: '四季豆、豌豆', fridge: 5, pantry: 1, best: 'fridge' },
  okra: { name: '秋葵', fridge: 3, pantry: 1, best: 'fridge' },
  mushroom: { name: '菇類', fridge: 5, pantry: 1, freezer: 30, best: 'fridge' },
  carrot: { name: '紅蘿蔔', fridge: 21, pantry: 7, best: 'fridge' },
  daikon: { name: '白蘿蔔', fridge: 14, pantry: 5, best: 'fridge' },
  potato: { name: '馬鈴薯', pantry: 30, fridge: 14, best: 'pantry' },
  sweet_potato: { name: '地瓜', pantry: 21, best: 'pantry' },
  taro: { name: '芋頭', pantry: 14, freezer: 90, best: 'pantry' },
  onion: { name: '洋蔥', pantry: 30, fridge: 30, best: 'pantry' },
  garlic: { name: '大蒜', pantry: 60, best: 'pantry' },
  ginger: { name: '薑', fridge: 21, pantry: 14, best: 'fridge' },
  bamboo_shoot: { name: '竹筍', fridge: 3, pantry: 1, best: 'fridge' },
  yam: { name: '山藥', fridge: 14, pantry: 14, best: 'pantry' },
  lotus_root: { name: '蓮藕', fridge: 5, pantry: 2, best: 'fridge' },
  burdock: { name: '牛蒡', fridge: 14, pantry: 5, best: 'fridge' },

  banana: { name: '香蕉', pantry: 4, fridge: 3, best: 'pantry' },
  apple: { name: '蘋果', fridge: 30, pantry: 7, best: 'fridge' },
  guava: { name: '芭樂', fridge: 7, pantry: 3, best: 'fridge' },
  citrus: { name: '柳丁、橘子', fridge: 21, pantry: 7, best: 'fridge' },
  lemon: { name: '檸檬', fridge: 21, pantry: 7, best: 'fridge' },
  grape: { name: '葡萄', fridge: 5, pantry: 1, best: 'fridge' },
  strawberry: { name: '草莓', fridge: 3, pantry: 1, best: 'fridge' },
  blueberry: { name: '藍莓', fridge: 7, pantry: 1, best: 'fridge' },
  kiwi: { name: '奇異果', fridge: 21, pantry: 5, best: 'fridge' },
  mango: { name: '芒果', fridge: 5, pantry: 3, best: 'pantry' },
  papaya: { name: '木瓜', fridge: 5, pantry: 3, best: 'pantry' },
  pineapple: { name: '鳳梨', fridge: 5, pantry: 3, best: 'pantry' },
  watermelon: { name: '西瓜（整顆）', fridge: 10, pantry: 7, best: 'pantry' },
  melon: { name: '哈密瓜', fridge: 5, pantry: 4, best: 'pantry' },
  wax_apple: { name: '蓮霧', fridge: 5, pantry: 1, best: 'fridge' },
  pear: { name: '梨子', fridge: 21, pantry: 5, best: 'fridge' },
  peach: { name: '水蜜桃', fridge: 4, pantry: 2, best: 'fridge' },
  avocado: { name: '酪梨', fridge: 4, pantry: 4, best: 'pantry' },
  dragon_fruit: { name: '火龍果', fridge: 7, pantry: 4, best: 'fridge' },
  sugar_apple: { name: '釋迦', pantry: 3, fridge: 2, best: 'pantry' },
  lychee_longan: { name: '荔枝、龍眼', fridge: 4, pantry: 1, best: 'fridge' },
  cherry: { name: '櫻桃', fridge: 4, pantry: 1, best: 'fridge' },
  persimmon: { name: '柿子', fridge: 14, pantry: 7, best: 'pantry' },
  jujube: { name: '棗子', fridge: 7, pantry: 2, best: 'fridge' },

  egg: { name: '雞蛋', fridge: 21, pantry: 7, best: 'fridge' },
  tofu: { name: '豆腐', fridge: 3, freezer: 60, best: 'fridge' },
  pork: { name: '豬肉', fridge: 2, freezer: 90, best: 'fridge' },
  chicken: { name: '雞肉', fridge: 2, freezer: 90, best: 'fridge' },
  beef: { name: '牛肉', fridge: 3, freezer: 120, best: 'fridge' },
  ground_meat: { name: '絞肉', fridge: 1, freezer: 60, best: 'fridge' },
  fish: { name: '魚', fridge: 1, freezer: 90, best: 'fridge' },
  seafood: { name: '蝦、蛤蜊、海鮮', fridge: 1, freezer: 90, best: 'fridge' },
  bread: { name: '麵包', pantry: 3, fridge: 5, freezer: 30, best: 'pantry' },
  cooked: { name: '熟食、剩菜', fridge: 3, freezer: 30, best: 'fridge' },
} satisfies Record<string, ProduceInfo>;

export type ProduceKey = keyof typeof PRODUCE;
export const PRODUCE_KEYS = Object.keys(PRODUCE) as [ProduceKey, ...ProduceKey[]];

export type Condition = 'fresh' | 'ripe' | 'overripe' | 'cut';

/** 沒有冷凍資料的蔬果，冷凍一律抓 30 天（多半需要先燙過）。 */
const DEFAULT_FREEZER = 30;
/** 切開的蔬果：冷藏最多 3 天、常溫 1 天。 */
const CUT_FRIDGE = 3;

export function shelfDays(info: ProduceInfo, location: Location, condition: Condition): number {
  const base =
    location === 'freezer' ? info.freezer ?? DEFAULT_FREEZER
    : location === 'fridge' ? info.fridge ?? info.pantry ?? 3
    : info.pantry ?? Math.max(1, Math.floor((info.fridge ?? 2) / 3));
  if (location === 'freezer') return base;
  switch (condition) {
    case 'cut': return Math.min(base, location === 'fridge' ? CUT_FRIDGE : 1);
    case 'overripe': return 1;
    case 'ripe': return Math.max(1, Math.round(base / 2));
    default: return base;
  }
}

export interface ShelfEstimate {
  days: Record<Location, number>;
  best: Location;
  /** 表內品項或 AI 推估 */
  source: 'table' | 'ai';
}

/** 依品項＋狀態算出三種存放方式的天數；表裡沒有的品項用 AI 的推估（限制在合理範圍內）。 */
export function estimateShelf(
  key: ProduceKey | 'other',
  condition: Condition,
  aiDays: { fridge: number | null; pantry: number | null } | null,
  aiBest: Location,
): ShelfEstimate | null {
  if (key !== 'other') {
    const info: ProduceInfo = PRODUCE[key];
    return {
      days: {
        fridge: shelfDays(info, 'fridge', condition),
        pantry: shelfDays(info, 'pantry', condition),
        freezer: shelfDays(info, 'freezer', condition),
      },
      best: condition === 'cut' ? 'fridge' : info.best,
      source: 'table',
    };
  }
  if (!aiDays || (!aiDays.fridge && !aiDays.pantry)) return null;
  const clamp = (n: number) => Math.min(30, Math.max(1, Math.round(n)));
  const info: ProduceInfo = {
    name: '',
    fridge: aiDays.fridge ? clamp(aiDays.fridge) : undefined,
    pantry: aiDays.pantry ? clamp(aiDays.pantry) : undefined,
    best: aiBest,
  };
  return {
    days: {
      fridge: shelfDays(info, 'fridge', condition),
      pantry: shelfDays(info, 'pantry', condition),
      freezer: shelfDays(info, 'freezer', condition),
    },
    best: condition === 'cut' ? 'fridge' : aiBest,
    source: 'ai',
  };
}

export function estimatedExpiry(est: ShelfEstimate, location: Location, today: ISODate): ISODate {
  // 第 N 天到期：今天買的葉菜冷藏 4 天 → 提醒在 4 天後
  return addDays(today, est.days[location]);
}
