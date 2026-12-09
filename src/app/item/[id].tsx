import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ItemForm, type FormValue } from '../../components/ItemForm';
import { openInCalendar } from '../../lib/calendar';
import { useStore } from '../../lib/store';
import type { RemovalReason } from '../../lib/types';
import { C } from '../../theme';

export default function EditItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, update, remove } = useStore();
  const item = items.find((it) => it.id === id);
  const [value, setValue] = useState<FormValue | null>(
    item ? { name: item.name, expiry: item.expiry, location: item.location } : null,
  );

  if (!item || !value) {
    return <View style={s.screen} />;
  }

  const dirty = value.name !== item.name || value.expiry !== item.expiry || value.location !== item.location;
  const valid = !!value.name.trim() && !!value.expiry;

  const save = () => {
    if (!valid) return;
    update(item.id, {
      name: value.name.trim(),
      expiry: value.expiry!,
      location: value.location,
      dateSource: value.expiry !== item.expiry ? 'manual' : item.dateSource,
    });
    router.back();
  };

  const finish = (reason: RemovalReason) => {
    remove(item.id, reason);
    router.back();
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <ItemForm
          value={value}
          onChange={setValue}
          dateNote={item.dateSource === 'estimated' ? '推估' : item.dateSource === 'printed' ? '包裝上的日期' : null}
        />
        {dirty && (
          <Pressable style={[s.save, !valid && { opacity: 0.4 }]} onPress={save} disabled={!valid}>
            <Text style={s.saveText}>儲存</Text>
          </Pressable>
        )}
        {Platform.OS === 'web' && !dirty && (
          <Pressable style={s.calendar} onPress={() => openInCalendar(item)}>
            <Ionicons name="calendar-outline" size={20} color={C.primary} />
            <Text style={s.calendarText}>加到行事曆</Text>
          </Pressable>
        )}
      </ScrollView>
      <View style={s.footer}>
        <Pressable style={[s.btn, s.eaten]} onPress={() => finish('eaten')}>
          <Text style={s.eatenText}>吃完了</Text>
        </Pressable>
        <Pressable style={[s.btn, s.discard]} onPress={() => finish('discarded')}>
          <Text style={s.discardText}>丟掉了</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { padding: 20, gap: 24 },
  save: { backgroundColor: C.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  saveText: { color: C.primaryText, fontSize: 17, fontWeight: '700' },
  calendar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, paddingVertical: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  calendarText: { color: C.primary, fontSize: 16, fontWeight: '600' },
  footer: { flexDirection: 'row', gap: 10, padding: 20, paddingBottom: 36 },
  btn: { flex: 1, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  eaten: { backgroundColor: '#E3F1E9' },
  eatenText: { color: C.primary, fontSize: 17, fontWeight: '700' },
  discard: { backgroundColor: '#F7E4E2' },
  discardText: { color: '#B42318', fontSize: 17, fontWeight: '700' },
});
