import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { fromISO, todayISO } from './dates';
import { planReminders } from './reminders';
import type { FoodItem } from './types';

/** 傍晚 5 點提醒：正好是決定晚餐、下班順路買菜的時間。 */
export const REMINDER_HOUR = 17;
const CHANNEL = 'expiry';

const supported = Platform.OS === 'ios' || Platform.OS === 'android';

export function setupNotificationHandler() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: '到期提醒',
      // eslint-disable-next-line import/namespace -- 有匯出，lint 解析不到
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return asked.granted;
}

let syncing: Promise<void> = Promise.resolve();

/** 每次清單變動就整批重排：清掉舊的，依最新清單排新的。 */
export function syncReminders(items: FoodItem[]): Promise<void> {
  if (!supported) return Promise.resolve();
  syncing = syncing.then(() => doSync(items)).catch(() => {});
  return syncing;
}

async function doSync(items: FoodItem[]) {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = new Date();
  const includeToday = now.getHours() < REMINDER_HOUR;
  const plan = planReminders(items, todayISO(now), includeToday);

  for (const r of plan) {
    const date = fromISO(r.date);
    date.setHours(REMINDER_HOUR, 0, 0, 0);
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
  }
}

export async function sendTestNotification(body: string) {
  if (!supported) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: '有食材快到期', body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
    },
  });
}
