import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ItemForm, type FormValue } from '@/components/ItemForm';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { todayISO } from '@/lib/dates';
import { prepareImage } from '@/lib/image';
import { estimatedExpiry } from '@/lib/produce';
import { createClient, interpret, readImages, type ImageInput, type RecognitionResult } from '@/lib/recognize';
import { useStore } from '@/lib/store';
import { LOCATION_LABEL, type DateSource, type Location } from '@/lib/types';
import { Images, PenLine, X, Zap, ZapOff } from 'lucide-react-native';

type Phase = 'camera' | 'reading' | 'review';
interface Shot { uri: string; input: ImageInput }

const haptic = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS !== 'web') Haptics.impactAsync(style);
};

export default function Scan() {
  const { apiKey, add } = useStore();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [torch, setTorch] = useState(false);

  const [phase, setPhase] = useState<Phase>('camera');
  const [shots, setShots] = useState<Shot[]>([]);
  const [result, setResult] = useState<RecognitionResult | null>(null);
  const [form, setForm] = useState<FormValue>({ name: '', expiry: null, location: 'fridge' });
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  const client = useMemo(() => (apiKey ? createClient(apiKey) : null), [apiKey]);
  const need = phase === 'camera' && shots.length > 0 ? result?.need ?? null : null;

  const reset = () => {
    setShots([]);
    setResult(null);
    setForm({ name: '', expiry: null, location: 'fridge' });
    setError(null);
    setPhase('camera');
  };

  const openReview = (r: RecognitionResult | null) => {
    setForm({ name: r?.name ?? '', expiry: r?.expiry ?? null, location: r?.location ?? 'fridge' });
    setPhase('review');
  };

  const recognize = async (shot: Shot) => {
    const all = [...shots, shot];
    setShots(all);
    setError(null);
    if (!client) {
      openReview(null);
      return;
    }
    setPhase('reading');
    try {
      const { reading } = await readImages(client, all.map((x) => x.input));
      const r = interpret(reading, todayISO());
      setResult(r);
      if (r.need && all.length < 2) {
        haptic(Haptics.ImpactFeedbackStyle.Light);
        setPhase('camera');
      } else {
        haptic(Haptics.ImpactFeedbackStyle.Medium);
        openReview(r);
      }
    } catch (e) {
      setShots(shots);
      setError('辨識失敗，再拍一次');
      setPhase('camera');
      console.warn('recognize failed', e);
    }
  };

  const shoot = async () => {
    if (!camera.current || !cameraReady || phase !== 'camera') return;
    haptic(Haptics.ImpactFeedbackStyle.Light);
    const photo = await camera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
    if (!photo) return;
    const input = await prepareImage(photo.uri, photo.width, photo.height);
    await recognize({ uri: photo.uri, input });
  };

  const pick = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (picked.canceled || !picked.assets[0]) return;
    const a = picked.assets[0];
    const input = await prepareImage(a.uri, a.width, a.height);
    await recognize({ uri: a.uri, input });
  };

  const estimateFor = (loc: Location) =>
    result?.estimate ? estimatedExpiry(result.estimate, loc, todayISO()) : null;
  const isEstimate = !!result?.estimate && form.expiry === estimateFor(form.location);
  const isPrinted = result?.dateSource === 'printed' && form.expiry === result.expiry;

  // 日期還是推估值時，換存放位置就跟著重算（香蕉從常溫改冷藏，天數會變）
  const onFormChange = (v: FormValue) => {
    if (v.location !== form.location && isEstimate) {
      setForm({ ...v, expiry: estimateFor(v.location) });
    } else {
      setForm(v);
    }
  };

  const save = () => {
    if (!form.name.trim() || !form.expiry) return;
    const dateSource: DateSource = isEstimate ? 'estimated' : isPrinted ? 'printed' : 'manual';
    add({ name: form.name.trim(), expiry: form.expiry, location: form.location, dateSource });
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    setAdded((a) => [...a, form.name.trim()]);
    reset();
  };

  const dateNote = isEstimate && result?.estimate
    ? `推估：${LOCATION_LABEL[form.location]}約 ${result.estimate.days[form.location]} 天`
    : isPrinted
      ? result?.uncertain ? '請確認月和日' : '包裝上的日期'
      : null;

  if (!permission) return <View className="flex-1 bg-black" />;

  const round = 'h-12 w-12 items-center justify-center rounded-full bg-black/45 active:bg-black/60 web:hover:bg-black/60 web:focus-visible:ring-2 web:focus-visible:ring-white web:outline-none';

  return (
    <View className="flex-1 bg-black">
      {permission.granted ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          onCameraReady={() => setCameraReady(true)}
        />
      ) : (
        <View className="flex-1 items-center justify-center gap-4 px-8">
          <Text className="text-center text-base text-white/80">拍食品包裝需要使用相機</Text>
          <Button variant="secondary" size="lg" className="h-12" onPress={requestPermission}>
            <Text className="text-base">允許使用相機</Text>
          </Button>
        </View>
      )}

      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View className="flex-row items-center justify-between px-4 pt-2">
          <Pressable hitSlop={8} onPress={() => router.back()} className={round} accessibilityRole="button" accessibilityLabel="關閉">
            <Icon as={X} size={24} className="text-white" />
          </Pressable>
          {added.length > 0 ? (
            <Button variant="secondary" className="h-11 rounded-full px-4" onPress={() => router.back()}>
              <Text className="tabular-nums">已加入 {added.length} 樣 · 完成</Text>
            </Button>
          ) : (
            <Pressable
              hitSlop={8}
              onPress={() => setTorch((t) => !t)}
              className={round}
              accessibilityRole="switch"
              accessibilityState={{ checked: torch }}
              accessibilityLabel="手電筒"
            >
              <Icon as={torch ? Zap : ZapOff} size={22} className="text-white" />
            </Pressable>
          )}
        </View>

        <View className="flex-1 items-center justify-end gap-2 px-6 pb-6" pointerEvents="none" aria-live="polite">
          {need && (
            <View className="items-center rounded-lg bg-black/70 px-5 py-3">
              <Text className="text-lg font-semibold text-white">{need === 'date' ? '再拍一張：日期' : '再拍一張：正面'}</Text>
              {result?.name && need === 'date' && <Text className="mt-0.5 text-sm text-white/75">{result.name}</Text>}
            </View>
          )}
          {error && (
            <View className="rounded-lg bg-black/70 px-5 py-3">
              <Text className="text-lg font-semibold text-white">{error}</Text>
            </View>
          )}
          {!apiKey && phase === 'camera' && (
            <View className="rounded-lg bg-black/70 px-5 py-3">
              <Text className="text-sm text-white/85">設定 API 金鑰後才能自動辨識</Text>
            </View>
          )}
        </View>

        <View className="flex-row items-center justify-around pb-6 pt-3">
          <Pressable onPress={pick} className={round} accessibilityRole="button" accessibilityLabel="從相簿選">
            <Icon as={Images} size={24} className="text-white" />
          </Pressable>
          <Pressable
            onPress={shoot}
            className="h-20 w-20 items-center justify-center rounded-full border-4 border-white active:opacity-80 web:hover:opacity-90 web:focus-visible:ring-2 web:focus-visible:ring-white web:outline-none web:focus-visible:ring-offset-2 web:focus-visible:ring-offset-black"
            accessibilityRole="button"
            accessibilityLabel="拍照"
          >
            <View className="h-16 w-16 rounded-full bg-white" />
          </Pressable>
          <Pressable onPress={() => openReview(result)} className={round} accessibilityRole="button" accessibilityLabel="手動輸入">
            <Icon as={PenLine} size={24} className="text-white" />
          </Pressable>
        </View>
      </SafeAreaView>

      {phase === 'reading' && (
        <View style={StyleSheet.absoluteFill} className="items-center justify-center gap-3 bg-black/55" role="status">
          <ActivityIndicator color="#fff" size="large" />
          <Text className="text-base text-white">讀取中…</Text>
        </View>
      )}

      {phase === 'review' && (
        <KeyboardAvoidingView style={StyleSheet.absoluteFill} className="bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView className="flex-1">
            <ScrollView contentContainerClassName="gap-6 p-5" keyboardShouldPersistTaps="handled">
              {shots.length > 0 && (
                <View className="flex-row gap-2">
                  {shots.map((x, i) => (
                    <Image
                      key={x.uri}
                      source={{ uri: x.uri }}
                      accessibilityLabel={`第 ${i + 1} 張照片`}
                      className="h-32 w-24 rounded-md border border-border bg-muted"
                    />
                  ))}
                </View>
              )}
              <ItemForm
                value={form}
                onChange={onFormChange}
                dateNote={dateNote}
                autoFocusName={!form.name && !!form.expiry}
                autoFocusDate={!!form.name && !form.expiry}
              />
            </ScrollView>
            <View className="flex-row gap-2 border-t border-border px-5 pb-4 pt-3">
              <Button variant="outline" size="lg" className="h-12 flex-1" onPress={reset}>
                <Text className="text-base">重拍</Text>
              </Button>
              <Button size="lg" className="h-12 flex-[2]" disabled={!form.name.trim() || !form.expiry} onPress={save}>
                <Text className="text-base">加入</Text>
              </Button>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}
