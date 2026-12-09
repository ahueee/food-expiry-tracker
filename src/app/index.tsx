import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { daysBetween, daysLeftLabel, formatDate, todayISO, urgencyOf } from '../lib/dates';
import { useStore } from '../lib/store';
import { LOCATION_LABEL, type FoodItem, type Location } from '../lib/types';
import { C, URGENCY_COLOR } from '../theme';

type Filter = 'all' | Location;
const FILTERS: [Filter, string][] = [['all', '全部'], ['fridge', '冷藏'], ['freezer', '冷凍'], ['pantry', '常溫']];

export default function Home() {
  const { ready, items, remove, undoRemove, lastRemoved } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [toast, setToast] = useState<string | null>(null);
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
    setToast(`${item.name} 吃完了`);
  };

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>冰箱</Text>
          {ready && items.length > 0 && (
            <Text style={s.subtitle}>{items.length} 樣</Text>
          )}
        </View>
        <Pressable hitSlop={12} onPress={() => router.push('/settings')} accessibilityLabel="設定">
          <Ionicons name="settings-outline" size={24} color={C.sub} />
        </Pressable>
      </View>

      {urgent.length > 0 && (
        <Pressable style={s.alert} onPress={() => setFilter('all')}>
          <Ionicons name="alarm-outline" size={20} color={URGENCY_COLOR.urgent} />
          <View style={{ flex: 1 }}>
            <Text style={s.alertTitle}>{urgent.length} 樣 3 天內到期</Text>
            <Text style={s.alertNames} numberOfLines={2}>{urgent.map((it) => it.name).join('、')}</Text>
          </View>
        </Pressable>
      )}

      {items.length > 0 && (
        <View style={s.filters}>
          {FILTERS.map(([key, label]) => (
            <Pressable key={key} onPress={() => setFilter(key)} style={[s.filter, filter === key && s.filterOn]}>
              <Text style={[s.filterText, filter === key && s.filterTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <FlatList
        data={list}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 8 }}
        ListEmptyComponent={
          ready ? (
            <View style={s.empty}>
              <Text style={s.emptyText}>{items.length === 0 ? '還沒有食材' : `${LOCATION_LABEL[filter as Location]}沒有東西`}</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => <Row item={item} today={today} onFinish={() => finish(item)} />}
      />

      <View style={s.bottom} pointerEvents="box-none">
        {toast && (
          <View style={s.toast}>
            <Text style={s.toastText} numberOfLines={1}>{toast}</Text>
            <Pressable hitSlop={10} onPress={() => { undoRemove(); setToast(null); }}>
              <Text style={s.undo}>復原</Text>
            </Pressable>
          </View>
        )}
        <View style={s.actions}>
          <Pressable style={s.secondary} onPress={() => router.push('/add')} accessibilityLabel="手動新增">
            <Ionicons name="create-outline" size={24} color={C.primary} />
          </Pressable>
          <Pressable style={s.primary} onPress={() => router.push('/scan')}>
            <Ionicons name="camera" size={22} color={C.primaryText} />
            <Text style={s.primaryText}>拍照登記</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function Row({ item, today, onFinish }: { item: FoodItem; today: string; onFinish: () => void }) {
  const left = daysBetween(today, item.expiry);
  const color = URGENCY_COLOR[urgencyOf(left)];
  return (
    <Pressable style={s.row} onPress={() => router.push(`/item/${item.id}`)}>
      <View style={[s.bar, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.name} numberOfLines={1}>{item.name}</Text>
        <Text style={s.meta}>
          {LOCATION_LABEL[item.location]} · {formatDate(item.expiry, today)}
          {item.dateSource === 'estimated' ? ' · 推估' : ''}
        </Text>
      </View>
      <Text style={[s.left, { color }]}>{daysLeftLabel(left)}</Text>
      <Pressable hitSlop={8} onPress={onFinish} style={s.done} accessibilityLabel={`${item.name} 吃完了`}>
        <Ionicons name="checkmark" size={20} color={C.primary} />
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 32, fontWeight: '800', color: C.text },
  subtitle: { fontSize: 14, color: C.sub, marginTop: 2 },
  alert: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginHorizontal: 16, marginTop: 4, padding: 14, borderRadius: 14, backgroundColor: '#FDECEC' },
  alertTitle: { fontSize: 15, fontWeight: '700', color: '#B42318' },
  alertNames: { fontSize: 14, color: C.text, marginTop: 2 },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  filter: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: C.chip },
  filterOn: { backgroundColor: C.text },
  filterText: { fontSize: 14, color: C.text },
  filterTextOn: { color: '#fff', fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, paddingVertical: 14, paddingRight: 10, overflow: 'hidden' },
  bar: { width: 5, alignSelf: 'stretch', marginRight: 12, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  name: { fontSize: 17, fontWeight: '600', color: C.text },
  meta: { fontSize: 13, color: C.sub, marginTop: 3 },
  left: { fontSize: 14, fontWeight: '600', marginHorizontal: 10 },
  done: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingTop: 120 },
  emptyText: { fontSize: 16, color: C.sub },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingBottom: 34, gap: 10 },
  toast: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.text, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  toastText: { flex: 1, color: '#fff', fontSize: 15 },
  undo: { color: '#8FD3AE', fontSize: 15, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10 },
  secondary: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  primary: { flex: 1, height: 56, borderRadius: 16, backgroundColor: C.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { color: C.primaryText, fontSize: 17, fontWeight: '700' },
});
