import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { daysBetween, todayISO } from '@/lib/dates';
import { ensurePermission, sendTestNotification } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { useState } from 'react';
import { Platform, ScrollView } from 'react-native';

export default function Settings() {
  const { apiKey, setApiKey, items } = useStore();
  const [draft, setDraft] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const save = async () => {
    await setApiKey(draft.trim());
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
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4" keyboardShouldPersistTaps="handled">
      <Card>
        <CardHeader>
          <CardTitle nativeID="api-key">Claude API 金鑰</CardTitle>
          <CardDescription>拍照辨識用，只存在這支手機</CardDescription>
        </CardHeader>
        <CardContent className="gap-3">
          <Input
            aria-labelledby="api-key"
            className="h-11 text-base"
            value={draft}
            onChangeText={(t) => { setDraft(t); setSaved(false); }}
            placeholder="sk-ant-…"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            secureTextEntry
          />
          <Button className="h-11" disabled={draft.trim() === apiKey} onPress={save}>
            <Text>{saved ? '已儲存' : '儲存'}</Text>
          </Button>
        </CardContent>
      </Card>

      {Platform.OS !== 'web' && (
        <Card>
          <CardHeader>
            <CardTitle>到期提醒</CardTitle>
            <CardDescription>到期前 3 天、當天 17:00；長期存放品另在 1 個月前提醒</CardDescription>
          </CardHeader>
          <CardContent className="gap-3">
            <Button variant="outline" className="h-11" onPress={test}>
              <Text>傳一則測試通知</Text>
            </Button>
            {notifyMsg && <Text variant="muted" role="status">{notifyMsg}</Text>}
          </CardContent>
        </Card>
      )}
    </ScrollView>
  );
}
