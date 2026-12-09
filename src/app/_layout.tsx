import '../../global.css';

import { ensurePermission, setupNotificationHandler } from '@/lib/notifications';
import { StoreProvider } from '@/lib/store';
import { C } from '@/theme';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

setupNotificationHandler();

export default function RootLayout() {
  useEffect(() => {
    ensurePermission();
  }, []);

  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.background },
          headerShadowVisible: true,
          headerTintColor: C.foreground,
          headerTitleStyle: { color: C.foreground, fontWeight: '600' },
          contentStyle: { backgroundColor: C.background },
          headerBackTitle: '返回',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: '冰箱' }} />
        <Stack.Screen name="scan" options={{ headerShown: false, title: '拍照登記', presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="item/[id]" options={{ title: '編輯', presentation: 'modal' }} />
        <Stack.Screen name="add" options={{ title: '新增', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: '設定' }} />
      </Stack>
      <PortalHost />
    </StoreProvider>
  );
}
