import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ensurePermission, setupNotificationHandler } from '../lib/notifications';
import { StoreProvider } from '../lib/store';
import { C } from '../theme';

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
          headerStyle: { backgroundColor: C.bg },
          headerShadowVisible: false,
          headerTintColor: C.primary,
          headerTitleStyle: { color: C.text },
          contentStyle: { backgroundColor: C.bg },
          headerBackTitle: '返回',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="scan" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="item/[id]" options={{ title: '', presentation: 'modal' }} />
        <Stack.Screen name="add" options={{ title: '新增', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: '設定' }} />
      </Stack>
    </StoreProvider>
  );
}
