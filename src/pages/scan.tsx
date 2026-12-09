import { CameraIcon, ImagesIcon, PenLineIcon, XIcon, ZapIcon, ZapOffIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ItemForm, type FormValue } from '@/components/item-form'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { useCamera } from '@/hooks/use-camera'
import { todayISO } from '@/lib/dates'
import { photoFromFile, photoFromVideo, type Photo } from '@/lib/image'
import { estimatedExpiry } from '@/lib/produce'
import { createClient, interpret, readImages, type RecognitionResult } from '@/lib/recognize'
import { useStore } from '@/lib/store'
import { LOCATION_LABEL, type DateSource, type Location } from '@/lib/types'

type Phase = 'camera' | 'reading' | 'review'

const EMPTY_FORM: FormValue = { name: '', expiry: null, location: 'fridge' }

export function ScanPage() {
  const { apiKey, add } = useStore()
  const camera = useCamera()
  const captureInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  const [phase, setPhase] = useState<Phase>('camera')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [result, setResult] = useState<RecognitionResult | null>(null)
  const [form, setForm] = useState<FormValue>(EMPTY_FORM)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(0)

  const client = useMemo(() => (apiKey ? createClient(apiKey) : null), [apiKey])
  const need = phase === 'camera' && photos.length > 0 ? result?.need ?? null : null

  const reset = () => {
    setPhotos([])
    setResult(null)
    setForm(EMPTY_FORM)
    setError(false)
    setPhase('camera')
  }

  const openReview = (r: RecognitionResult | null) => {
    setForm({ name: r?.name ?? '', expiry: r?.expiry ?? null, location: r?.location ?? 'fridge' })
    setPhase('review')
  }

  // 拍一張先辨識；缺日期或品名才請使用者補拍第二張，兩張一起送
  const recognize = async (photo: Photo) => {
    const all = [...photos, photo]
    setPhotos(all)
    setError(false)
    if (!client) {
      openReview(null)
      return
    }
    setPhase('reading')
    try {
      const { reading } = await readImages(client, all.map((p) => p.input))
      const r = interpret(reading, todayISO())
      setResult(r)
      if (r.need && all.length < 2) setPhase('camera')
      else openReview(r)
    } catch (e) {
      console.warn('recognize failed', e)
      setPhotos(photos)
      setError(true)
      setPhase('camera')
    }
  }

  const shoot = () => {
    const video = camera.videoEl.current
    if (camera.state === 'ready' && video?.videoWidth) void recognize(photoFromVideo(video))
    else captureInput.current?.click()
  }

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await recognize(await photoFromFile(file))
  }

  const estimateFor = (loc: Location) => (result?.estimate ? estimatedExpiry(result.estimate, loc, todayISO()) : null)
  const isEstimate = !!result?.estimate && form.expiry === estimateFor(form.location)
  const isPrinted = result?.dateSource === 'printed' && form.expiry === result.expiry

  // 日期還是推估值時，換存放位置就跟著重算（香蕉常溫改冷藏，天數不同）
  const onFormChange = (v: FormValue) => {
    if (v.location !== form.location && isEstimate) setForm({ ...v, expiry: estimateFor(v.location) })
    else setForm(v)
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name || !form.expiry) return
    const dateSource: DateSource = isEstimate ? 'estimated' : isPrinted ? 'printed' : 'manual'
    add({ name, expiry: form.expiry, location: form.location, dateSource })
    setAdded((n) => n + 1)
    reset()
  }

  const dateNote =
    isEstimate && result?.estimate
      ? `推估：${LOCATION_LABEL[form.location]}約 ${result.estimate.days[form.location]} 天`
      : isPrinted
        ? result?.uncertain
          ? '請確認月和日'
          : '包裝上的日期'
        : null

  const fileInputs = (
    <>
      <input ref={captureInput} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={galleryInput} type="file" accept="image/*" hidden onChange={onFile} />
    </>
  )

  if (phase === 'review') {
    return (
      <form onSubmit={save} className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between border-b px-4 pt-[env(safe-area-inset-top)]">
          <h1 className="py-3 text-base font-semibold">確認內容</h1>
          <Button type="button" variant="ghost" size="sm" onClick={reset}>
            重拍
          </Button>
        </header>
        <main className="flex flex-1 flex-col gap-6 p-5">
          {photos.length > 0 && (
            <div className="flex gap-2">
              {photos.map((p, i) => (
                <img
                  key={p.preview.slice(-32)}
                  src={p.preview}
                  alt={`第 ${i + 1} 張照片`}
                  width={96}
                  height={128}
                  className="h-32 w-24 rounded-md border object-cover"
                />
              ))}
            </div>
          )}
          <ItemForm
            value={form}
            onChange={onFormChange}
            dateNote={dateNote}
            autoFocus={!form.name && form.expiry ? 'name' : form.name && !form.expiry ? 'date' : undefined}
          />
        </main>
        <footer className="flex gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <Button type="button" variant="outline" size="lg" className="flex-1" asChild>
            <Link to="/">取消</Link>
          </Button>
          <Button type="submit" size="lg" className="flex-[2]" disabled={!form.name.trim() || !form.expiry}>
            加入
          </Button>
        </footer>
      </form>
    )
  }

  const cameraOff = camera.state === 'denied' || camera.state === 'unavailable'

  return (
    <div className="dark fixed inset-0 flex flex-col bg-black text-foreground">
      {fileInputs}
      <video
        ref={camera.videoRef}
        playsInline
        muted
        aria-hidden
        className="absolute inset-0 size-full object-cover"
      />

      <header className="relative flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <Button variant="secondary" size="icon-lg" className="rounded-full" asChild>
          <Link to="/" aria-label="關閉">
            <XIcon />
          </Link>
        </Button>
        {added > 0 ? (
          <Button variant="secondary" className="rounded-full tabular-nums" asChild>
            <Link to="/">已加入 {added} 樣 · 完成</Link>
          </Button>
        ) : (
          camera.torchSupported && (
            <Button
              variant="secondary"
              size="icon-lg"
              className="rounded-full"
              aria-label="手電筒"
              aria-pressed={camera.torch}
              onClick={() => camera.setTorch(!camera.torch)}
            >
              {camera.torch ? <ZapIcon /> : <ZapOffIcon />}
            </Button>
          )
        )}
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-end gap-2 px-6 pb-6" aria-live="polite">
        {cameraOff && (
          <Empty className="flex-1">
            <EmptyHeader>
              <EmptyTitle>{camera.state === 'denied' ? '相機權限沒有開啟' : '這裡無法直接開相機'}</EmptyTitle>
              <EmptyDescription>
                {camera.state === 'denied' ? '可到 iPhone 設定 › Safari › 相機 開啟，或改用系統相機拍照。' : '改用系統相機拍照。'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => captureInput.current?.click()}>
                <CameraIcon data-icon="inline-start" />
                用系統相機拍照
              </Button>
            </EmptyContent>
          </Empty>
        )}
        {phase === 'reading' && (
          <Alert className="w-auto">
            <Spinner />
            <AlertTitle>讀取中…</AlertTitle>
          </Alert>
        )}
        {need && (
          <Alert className="w-auto">
            <CameraIcon />
            <AlertTitle>{need === 'date' ? '再拍一張：日期' : '再拍一張：正面'}</AlertTitle>
            {result?.name && need === 'date' && <AlertDescription>{result.name}</AlertDescription>}
          </Alert>
        )}
        {error && (
          <Alert variant="destructive" className="w-auto">
            <AlertTitle>辨識失敗，再拍一次</AlertTitle>
          </Alert>
        )}
        {!apiKey && (
          <Alert className="w-auto">
            <AlertDescription>
              <Link to="/settings" className="underline underline-offset-4">
                設定 API 金鑰
              </Link>
              後才能自動辨識
            </AlertDescription>
          </Alert>
        )}
      </main>

      <footer className="relative flex items-center justify-around pt-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <Button
          variant="secondary"
          size="icon-lg"
          className="rounded-full"
          aria-label="從相簿選"
          disabled={phase === 'reading'}
          onClick={() => galleryInput.current?.click()}
        >
          <ImagesIcon />
        </Button>
        <button
          type="button"
          aria-label="拍照"
          disabled={phase === 'reading'}
          onClick={shoot}
          className="flex size-20 items-center justify-center rounded-full border-4 border-white outline-none transition-transform focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:opacity-50 motion-reduce:transition-none"
        >
          <span className="size-16 rounded-full bg-white" />
        </button>
        <Button
          variant="secondary"
          size="icon-lg"
          className="rounded-full"
          aria-label="手動輸入"
          disabled={phase === 'reading'}
          onClick={() => openReview(result)}
        >
          <PenLineIcon />
        </Button>
      </footer>
    </div>
  )
}
