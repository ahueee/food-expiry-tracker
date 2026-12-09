import { DaysLeft } from '@/components/DaysLeft';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { daysBetween, formatDate, todayISO } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { LOCATION_LABEL, type FoodItem, type Location } from '@/lib/types';
import * as Haptics from 'expo-haptics';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Camera, Check, PenLine, Settings, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, Platform, Pressable, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type Filter = 'all' | Location;
const FILTERS: [Filter, string][] = [['all', '全部'], ['fridge', '冷藏'], ['freezer', '冷凍'], ['pantry', '常溫']];

export default function Home() {
  const { ready, items, remove, undoRemove, lastRemoved } = useStore();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ at?: string }>();
  const filter: Filter = FILTERS.some(([k]) => k === params.at) ? (params.at as Filter) : 'all';
  const setFilter = (f: Filter) => router.setParams({ at: f === 'all' ? undefined : f });

  // 任何移除（清單打勾、編輯頁的吃完／丟掉）都給 4 秒復原
  const [toast, setToast] = useState<string | null>(null);
  const [seenRemoved, setSeenRemoved] = useState(lastRemoved);
  if (lastRemoved !== seenRemoved) {
    setSeenRemoved(lastRemoved);
    if (lastRemoved) setToast(`${lastRemoved.name} ${lastRemoved.reason === 'eaten' ? '吃完了' : '丟掉了'}`);
  }
  const today = todayISO();

  const list = items
    .filter((it) => filter === 'all' || it.location === filter)
    .sort((a, b) => a.expiry.localeCompare(b.expiry) || a.name.localeCompare(b.name));

  const urgent = items
    .filter((it) => daysBetween(today, it.expiry) <= 3)
    .sort((a, b) => a.expiry.localeCompare(b.expiry));

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast, lastRemoved]);

  const finish = (item: FoodItem) => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    remove(item.id, 'eaten');
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
        <View>
          <Text role="heading" aria-level={1} className="text-3xl font-semibold tracking-tight">冰箱</Text>
          {ready && items.length > 0 && <Text variant="muted" className="tabular-nums">{items.length} 樣</Text>}
        </View>
        <Button variant="ghost" size="icon" className="h-11 w-11" onPress={() => router.push('/settings')} accessibilityLabel="設定">
          <Icon as={Settings} size={22} className="text-muted-foreground" />
        </Button>
      </View>

      <FlatList
        data={list}
        keyExtractor={(it) => it.id}
        contentContainerClassName="px-4 pb-36"
        ListHeaderComponent={
          items.length > 0 ? (
            <View className="gap-3 pb-3">
              {urgent.length > 0 && (
                <View role="alert" className="flex-row gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
                  <Icon as={TriangleAlert} size={18} className="mt-0.5 text-destructive" />
                  <View className="flex-1 gap-1">
                    <Text className="font-medium text-destructive">{urgent.length} 樣 3 天內到期</Text>
                    <Text className="text-sm text-foreground/80" numberOfLines={2}>
                      {urgent.map((it) => it.name).join('、')}
                    </Text>
                  </View>
                </View>
              )}
              <ToggleGroup
                type="single"
                variant="outline"
                value={filter}
                onValueChange={(v) => v && setFilter(v as Filter)}
                className="w-full"
              >
                {FILTERS.map(([key, label], i) => (
                  <ToggleGroupItem
                    key={key}
                    value={key}
                    isFirst={i === 0}
                    isLast={i === FILTERS.length - 1}
                    className="h-10 flex-1"
                    accessibilityLabel={label}
                  >
                    <Text>{label}</Text>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          ready ? (
            <View className="items-center gap-1 pt-32">
              <Text className="text-base font-medium">
                {items.length === 0 ? '還沒有食材' : `${LOCATION_LABEL[filter as Location]}沒有東西`}
              </Text>
              {items.length === 0 && <Text variant="muted">拍一下包裝就能登記</Text>}
            </View>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View className="h-2" />}
        renderItem={({ item }) => <Row item={item} today={today} onFinish={() => finish(item)} />}
      />

      <View
        className="absolute inset-x-0 bottom-0 gap-3 border-t border-border bg-background/95 px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}
        pointerEvents="box-none"
      >
        {toast && (
          <View role="status" aria-live="polite" className="flex-row items-center rounded-lg border border-border bg-popover py-1 pl-4 pr-1 shadow-lg shadow-black/10">
            <Text className="flex-1 text-sm" numberOfLines={1}>{toast}</Text>
            <Button variant="ghost" size="sm" className="h-10" onPress={() => { undoRemove(); setToast(null); }}>
              <Text className="font-semibold">復原</Text>
            </Button>
          </View>
        )}
        <View className="flex-row gap-2">
          <Button variant="outline" size="icon" className="h-12 w-12" onPress={() => router.push('/add')} accessibilityLabel="手動新增">
            <Icon as={PenLine} size={20} />
          </Button>
          <Button size="lg" className="h-12 flex-1" onPress={() => router.push('/scan')}>
            <Icon as={Camera} size={20} />
            <Text className="text-base">拍照登記</Text>
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

function Row({ item, today, onFinish }: { item: FoodItem; today: string; onFinish: () => void }) {
  const left = daysBetween(today, item.expiry);
  return (
    <View className="flex-row items-center rounded-lg border border-border bg-card">
      <Link href={`/item/${item.id}`} asChild>
      <Pressable
        className="flex-1 flex-row items-center gap-3 py-3 pl-4 pr-2 rounded-l-lg active:bg-accent web:hover:bg-accent/60 web:outline-none web:focus-visible:ring-2 web:focus-visible:ring-ring"
        accessibilityLabel={`${item.name}，${LOCATION_LABEL[item.location]}，${formatDate(item.expiry, today)} 到期`}
      >
        <View className="min-w-0 flex-1">
          <Text className="text-base font-medium" numberOfLines={1}>{item.name}</Text>
          <Text variant="muted" className="mt-0.5 tabular-nums" numberOfLines={1}>
            {LOCATION_LABEL[item.location]} · {formatDate(item.expiry, today)}
            {item.dateSource === 'estimated' ? ' · 推估' : ''}
          </Text>
        </View>
        <DaysLeft days={left} />
      </Pressable>
      </Link>
      <Button
        variant="outline"
        size="icon"
        className="mr-3 h-11 w-11 rounded-full"
        onPress={onFinish}
        accessibilityLabel={`${item.name} 吃完了`}
      >
        <Icon as={Check} size={18} />
      </Button>
    </View>
  );
}
