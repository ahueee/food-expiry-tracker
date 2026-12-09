import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { ItemForm, type FormValue } from '../components/ItemForm';
import { useStore } from '../lib/store';
import { C } from '../theme';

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
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <ItemForm value={value} onChange={setValue} autoFocusName />
        <Pressable style={[s.save, !valid && { opacity: 0.4 }]} onPress={save} disabled={!valid}>
          <Text style={s.saveText}>加入</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { padding: 20, gap: 24 },
  save: { backgroundColor: C.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  saveText: { color: C.primaryText, fontSize: 17, fontWeight: '700' },
});
