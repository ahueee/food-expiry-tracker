import { ItemForm, type FormValue } from '@/components/ItemForm';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { openInCalendar } from '@/lib/calendar';
import { useStore } from '@/lib/store';
import type { RemovalReason } from '@/lib/types';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarPlus } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EditItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, update, remove } = useStore();
  const insets = useSafeAreaInsets();
  const item = items.find((it) => it.id === id);
  const [value, setValue] = useState<FormValue | null>(
    item ? { name: item.name, expiry: item.expiry, location: item.location } : null,
  );

  if (!item || !value) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background">
        <Text variant="muted">找不到這樣食材</Text>
        <Button variant="outline" onPress={() => router.replace('/')}>
          <Text>回清單</Text>
        </Button>
      </View>
    );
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
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-8 p-5" keyboardShouldPersistTaps="handled">
        <ItemForm
          value={value}
          onChange={setValue}
          dateNote={item.dateSource === 'estimated' ? '推估' : item.dateSource === 'printed' ? '包裝上的日期' : null}
        />
        {dirty ? (
          <Button size="lg" className="h-12" onPress={save} disabled={!valid}>
            <Text className="text-base">儲存</Text>
          </Button>
        ) : (
          Platform.OS === 'web' && (
            <Button variant="outline" size="lg" className="h-12" onPress={() => openInCalendar(item)}>
              <Icon as={CalendarPlus} size={18} />
              <Text className="text-base">加到行事曆</Text>
            </Button>
          )
        )}
      </ScrollView>
      <View className="flex-row gap-2 border-t border-border px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <Button variant="secondary" size="lg" className="h-12 flex-1" onPress={() => finish('eaten')}>
          <Text className="text-base">吃完了</Text>
        </Button>
        <Button variant="outline" size="lg" className="h-12 flex-1 border-destructive/40" onPress={() => finish('discarded')}>
          <Text className="text-base text-destructive">丟掉了</Text>
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
