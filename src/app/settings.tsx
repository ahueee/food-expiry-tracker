import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { daysBetween, todayISO } from '../lib/dates';
import { ensurePermission, sendTestNotification } from '../lib/notifications';
import { useStore } from '../lib/store';
import { C } from '../theme';

export default function Settings() {
  const { apiKey, setApiKey, items } = useStore();
  const [draft, setDraft] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const save = async () => {
    await setApiKey(draft);
    setSaved(true);
  };

  const test = async () => {
    const ok = await ensurePermission();
    if (!ok) {
      setNotifyMsg('通知沒有開啟，請到 iPhone 設定 › 通知 開啟');
      return;
    }
    const today = todayISO();
    const soon = items.filter((it) => daysBetween(today, it.expiry) <= 3).map((it) => it.name);
    await sendTestNotification(soon.length ? `3 天內到期：${soon.slice(0, 4).join('、')}` : '這是測試通知');
    setNotifyMsg('3 秒後會收到');
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
      <View style={s.section}>
        <Text style={s.label}>Claude API 金鑰</Text>
        <TextInput
          style={s.input}
          value={draft}
          onChangeText={(t) => { setDraft(t); setSaved(false); }}
          placeholder="sk-ant-…"
          placeholderTextColor="#B5B2AA"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Pressable style={[s.btn, draft === apiKey && { opacity: 0.4 }]} disabled={draft === apiKey} onPress={save}>
          <Text style={s.btnText}>{saved ? '已儲存' : '儲存'}</Text>
        </Pressable>
      </View>

      {Platform.OS !== 'web' && (
        <View style={s.section}>
          <Text style={s.label}>到期提醒</Text>
          <Text style={s.desc}>到期前 3 天、當天 17:00；長期存放品另在 1 個月前提醒</Text>
          <Pressable style={s.btnLight} onPress={test}>
            <Text style={s.btnLightText}>傳一則測試通知</Text>
          </Pressable>
          {notifyMsg && <Text style={s.desc}>{notifyMsg}</Text>}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { padding: 20, gap: 28 },
  section: { gap: 10 },
  label: { fontSize: 13, color: C.sub, fontWeight: '600' },
  desc: { fontSize: 14, color: C.sub },
  input: {
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.text,
  },
  btn: { backgroundColor: C.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: C.primaryText, fontSize: 16, fontWeight: '700' },
  btnLight: { backgroundColor: C.card, borderRadius: 12, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  btnLightText: { color: C.primary, fontSize: 16, fontWeight: '600' },
});
