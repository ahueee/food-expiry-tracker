import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import {
  expiryFromShelfLife, isPlausibleExpiry, makeISO, normalizeYear, type ISODate,
} from './dates';
import { estimateShelf, estimatedExpiry, PRODUCE_KEYS, type ShelfEstimate } from './produce';
import type { DateSource, Location } from './types';

export const MODEL = 'claude-opus-5-5';

const ReadingSchema = z.object({
  name: z.string().nullable().describe('繁體中文品名，品牌＋品項，12 字以內，例如「林鳳營鮮乳」「高麗菜」。看不出是什麼就填 null'),
  category: z.enum(['packaged', 'produce', 'other']).describe('packaged：有包裝的商品；produce：沒有包裝日期的蔬菜、水果、生鮮肉品海鮮'),
  date_kind: z.enum(['expiry', 'manufacture_with_shelf_life', 'manufacture_only', 'none']).describe(
    'expiry：看得到有效日期／賞味期限／EXP／BB；manufacture_with_shelf_life：只有製造日期，但同時看得到保存期限長度；manufacture_only：只有製造日期，看不到保存期限長度；none：照片裡沒有可讀的日期',
  ),
  date_text: z.string().nullable().describe('照片上日期的原文，照抄'),
  year: z.number().int().nullable().describe('照片上印的年份原樣：西元四碼、西元兩碼或民國年（例如 115）都照填，不要換算'),
  month: z.number().int().nullable(),
  day: z.number().int().nullable(),
  day_month_order_unclear: z.boolean().describe('像 05/06/27 這種無法確定哪個是月、哪個是日時為 true'),
  shelf_life_value: z.number().int().nullable().describe('date_kind 為 manufacture_with_shelf_life 時，保存期限的數字'),
  shelf_life_unit: z.enum(['day', 'month', 'year']).nullable(),
  storage: z.enum(['fridge', 'freezer', 'pantry']).describe('這個品項一般在台灣家庭怎麼存放：冷藏、冷凍或常溫'),
  produce_key: z.enum([...PRODUCE_KEYS, 'other']).nullable().describe('category 為 produce 時，最接近的生鮮類別；清單裡沒有就填 other。不是生鮮填 null'),
  produce_condition: z.enum(['fresh', 'ripe', 'overripe', 'cut']).nullable().describe('fresh：新鮮或還沒熟；ripe：已經熟了（例如香蕉出現黑點、酪梨變軟）；overripe：快壞了；cut：已切開'),
  produce_fridge_days: z.number().int().nullable().describe('只在 produce_key 為 other 時填：冷藏大約可放幾天'),
  produce_pantry_days: z.number().int().nullable().describe('只在 produce_key 為 other 時填：常溫大約可放幾天'),
});
export type Reading = z.infer<typeof ReadingSchema>;

const SYSTEM = `你負責從台灣家庭拍的食品照片中，讀出品名和到期日。

規則：
- 只讀照片中真的看得到的字，看不清楚的欄位填 null，不要猜。
- 日期常是噴墨點陣字、印在瓶蓋、罐底、封口或曲面上，請仔細辨認數字。
- 常見標示：有效日期、保存期限（有時指的是到期日）、賞味期限、EXP、BB、BEST BEFORE、製造日期、MFG、PRD。
- 包裝上同時有製造日和到期日時，讀到期日。
- 年份照原樣填：2027、27、115（民國）。
- 日本進口常見 2027.03.01；歐洲常見 日/月/年；美國常見 月/日/年。無法判斷時 day_month_order_unclear 填 true，並以台灣最常見的 年/月/日 或 日/月/年 判讀。
- 只有一個品項時讀那個品項；照片有多個品項時，讀畫面中央最大的那個。
- 沒有印日期的蔬菜、水果、肉品、海鮮、豆腐、散裝雞蛋、麵包、熟食，category 填 produce，並選最接近的 produce_key，看外觀判斷 produce_condition。
- 葉菜類統一用 leafy_greens（空心菜除外），各種菇用 mushroom，蝦蛤蜊等用 seafood。`;

export interface RecognitionResult {
  name: string | null;
  expiry: ISODate | null;
  dateSource: DateSource | null;
  location: Location;
  category: Reading['category'];
  /** 還需要補拍什麼：date 日期面、name 正面；null 表示完成 */
  need: 'date' | 'name' | null;
  uncertain: boolean;
  /** 生鮮的保存天數推估（冷藏／常溫／冷凍各幾天），改存放位置時用來重算 */
  estimate: ShelfEstimate | null;
  reading: Reading;
}

export interface ImageInput {
  base64: string;
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export function createClient(apiKey: string): Anthropic {
  // 金鑰只存在使用者自己的手機上，App 直接呼叫 API。
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

export interface ReadOutput {
  reading: Reading;
  usage: { input_tokens: number; output_tokens: number };
}

export async function readImages(client: Anthropic, images: ImageInput[]): Promise<ReadOutput> {
  const content: Anthropic.Beta.BetaContentBlockParam[] = images.map((img) => ({
    type: 'image',
    source: { type: 'base64', media_type: img.mediaType, data: img.base64 },
  }));
  content.push({
    type: 'text',
    text: images.length > 1
      ? '這幾張是同一個商品的不同面，請合在一起讀品名和到期日。'
      : '請讀出這個食品的品名和到期日。',
  });

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: betaZodOutputFormat(ReadingSchema) },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  });

  if (response.stop_reason === 'refusal') throw new Error('refused');
  if (!response.parsed_output) throw new Error(`unparsed: ${response.stop_reason}`);
  return {
    reading: response.parsed_output,
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  };
}

/** 把 AI 讀到的原始欄位轉成到期日，並判斷還缺什麼。日期換算一律在程式裡做，不讓模型算。 */
export function interpret(reading: Reading, today: ISODate): RecognitionResult {
  const base = {
    name: reading.name?.trim() || null,
    location: reading.storage,
    category: reading.category,
    reading,
  };

  let expiry: ISODate | null = null;
  const printed =
    reading.year !== null && reading.month !== null && reading.day !== null
      ? makeISO(normalizeYear(reading.year), reading.month, reading.day)
      : null;

  if (reading.date_kind === 'expiry') {
    expiry = printed;
  } else if (
    reading.date_kind === 'manufacture_with_shelf_life' && printed &&
    reading.shelf_life_value && reading.shelf_life_unit
  ) {
    expiry = expiryFromShelfLife(printed, reading.shelf_life_value, reading.shelf_life_unit);
  }

  if (expiry && !isPlausibleExpiry(expiry, today)) expiry = null;

  // 包裝上沒日期的生鮮：依品項推估
  let estimate: ShelfEstimate | null = null;
  let location: Location = reading.storage;
  if (!expiry && reading.category === 'produce' && reading.produce_key) {
    estimate = estimateShelf(
      reading.produce_key,
      reading.produce_condition ?? 'fresh',
      { fridge: reading.produce_fridge_days, pantry: reading.produce_pantry_days },
      reading.storage,
    );
    if (estimate) {
      location = estimate.best;
      expiry = estimatedExpiry(estimate, location, today);
      return {
        ...base, location, expiry, dateSource: 'estimated', estimate,
        need: base.name ? null : 'name', uncertain: false,
      };
    }
  }

  const need: RecognitionResult['need'] =
    !expiry && reading.category !== 'produce' ? 'date' : !base.name ? 'name' : null;

  return {
    ...base,
    expiry,
    location,
    dateSource: expiry ? 'printed' : null,
    need,
    uncertain: reading.day_month_order_unclear,
    estimate,
  };
}
