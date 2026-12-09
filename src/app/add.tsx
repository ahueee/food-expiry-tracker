import { ItemForm, type FormValue } from '@/components/ItemForm';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useStore } from '@/lib/store';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

export default function AddItem() {
  const { add } = useStore();
  const [value, setValue] = useState<FormValue>({ name: '', expiry: null, location: 'fridge' });
  const valid = !!value.name.trim() && !!value.expiry;

  const save = () => {
    if (!valid) return;
    add({ name: value.name.trim(), expiry: value.expiry!, location: value.location, dateSource: 'manual' });
    router.back();
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-8 p-5" keyboardShouldPersistTaps="handled">
        <ItemForm value={value} onChange={setValue} autoFocusName />
        <Button size="lg" className="h-12" onPress={save} disabled={!valid}>
          <Text className="text-base">加入</Text>
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
