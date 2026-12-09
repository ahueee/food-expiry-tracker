import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ItemForm, type FormValue } from '../components/ItemForm';
import { todayISO } from '../lib/dates';
import { estimatedExpiry } from '../lib/produce';
import { prepareImage } from '../lib/image';
import { createClient, interpret, readImages, type ImageInput, type RecognitionResult } from '../lib/recognize';
import { useStore } from '../lib/store';
import { LOCATION_LABEL, type DateSource, type Location } from '../lib/types';
import { C } from '../theme';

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

  if (!permission) return <View style={s.black} />;

  return (
    <View style={s.black}>
      {permission.granted ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          onCameraReady={() => setCameraReady(true)}
        />
      ) : (
        <View style={s.permission}>
          <Pressable style={s.permissionBtn} onPress={requestPermission}>
            <Text style={s.permissionText}>允許使用相機</Text>
          </Pressable>
        </View>
      )}

      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={s.top}>
          <Pressable hitSlop={12} onPress={() => router.back()} style={s.round} accessibilityLabel="關閉">
            <Ionicons name="close" size={24} color="#fff" />
          </Pressable>
          {added.length > 0 ? (
            <Pressable onPress={() => router.back()} style={s.donePill}>
              <Text style={s.donePillText}>已加入 {added.length} 樣 · 完成</Text>
            </Pressable>
          ) : (
            <Pressable hitSlop={12} onPress={() => setTorch((t) => !t)} style={s.round} accessibilityLabel="手電筒">
              <Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color="#fff" />
            </Pressable>
          )}
        </View>

        <View style={s.middle} pointerEvents="none">
          {need && (
            <View style={s.banner}>
              <Text style={s.bannerTitle}>{need === 'date' ? '再拍一張：日期' : '再拍一張：正面'}</Text>
              {result?.name && need === 'date' && <Text style={s.bannerSub}>{result.name}</Text>}
            </View>
          )}
          {error && <View style={s.banner}><Text style={s.bannerTitle}>{error}</Text></View>}
          {!apiKey && phase === 'camera' && (
            <View style={s.banner}><Text style={s.bannerSub}>設定 API 金鑰後才能自動辨識</Text></View>
          )}
        </View>

        <View style={s.bottom}>
          <Pressable onPress={pick} style={s.side} accessibilityLabel="從相簿選">
            <Ionicons name="images-outline" size={26} color="#fff" />
          </Pressable>
          <Pressable onPress={shoot} style={s.shutter} accessibilityLabel="拍照">
            <View style={s.shutterInner} />
          </Pressable>
          <Pressable onPress={() => openReview(result)} style={s.side} accessibilityLabel="手動輸入">
            <Ionicons name="create-outline" size={26} color="#fff" />
          </Pressable>
        </View>
      </SafeAreaView>

      {phase === 'reading' && (
        <View style={s.reading}>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={s.readingText}>讀取中</Text>
        </View>
      )}

      {phase === 'review' && (
        <KeyboardAvoidingView style={s.review} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={s.reviewBody} keyboardShouldPersistTaps="handled">
              {shots.length > 0 && (
                <View style={s.thumbs}>
                  {shots.map((x) => <Image key={x.uri} source={{ uri: x.uri }} style={s.thumb} />)}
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
            <View style={s.reviewFooter}>
              <Pressable style={s.retake} onPress={reset}>
                <Text style={s.retakeText}>重拍</Text>
              </Pressable>
              <Pressable
                style={[s.add, (!form.name.trim() || !form.expiry) && { opacity: 0.4 }]}
                disabled={!form.name.trim() || !form.expiry}
                onPress={save}
              >
                <Text style={s.addText}>加入</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  black: { flex: 1, backgroundColor: '#000' },
  permission: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  permissionBtn: { backgroundColor: C.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  permissionText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  donePill: { backgroundColor: C.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
  donePillText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 24, gap: 8 },
  banner: { backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, alignItems: 'center' },
  bannerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bannerSub: { color: '#ddd', fontSize: 14, marginTop: 2 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 24, paddingTop: 12 },
  side: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#fff' },
  reading: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  readingText: { color: '#fff', fontSize: 16 },
  review: { ...StyleSheet.absoluteFill, backgroundColor: C.bg },
  reviewBody: { padding: 20, gap: 20 },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: 96, height: 128, borderRadius: 10, backgroundColor: C.chip },
  reviewFooter: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8 },
  retake: { flex: 1, borderRadius: 14, paddingVertical: 15, alignItems: 'center', backgroundColor: C.chip },
  retakeText: { color: C.text, fontSize: 17, fontWeight: '600' },
  add: { flex: 2, borderRadius: 14, paddingVertical: 15, alignItems: 'center', backgroundColor: C.primary },
  addText: { color: C.primaryText, fontSize: 17, fontWeight: '700' },
});
