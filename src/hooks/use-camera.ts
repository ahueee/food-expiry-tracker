import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraState = 'starting' | 'ready' | 'denied' | 'unavailable'

type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean }

function attach(video: HTMLVideoElement, stream: MediaStream) {
  if (video.srcObject !== stream) video.srcObject = stream
  void video.play().catch(() => {})
}

// 非 HTTPS 或舊瀏覽器沒有 mediaDevices
const hasCamera = () => typeof navigator.mediaDevices?.getUserMedia === 'function'

/** 後鏡頭即時畫面；不支援或被拒時回報狀態，讓畫面改用系統相機。 */
export function useCamera() {
  const videoEl = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [state, setState] = useState<CameraState>(() =>
    hasCamera() ? 'starting' : 'unavailable',
  )
  const [torchSupported, setTorchSupported] = useState(false)
  const [torch, setTorchOn] = useState(false)

  useEffect(() => {
    if (!hasCamera()) return
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoEl.current) attach(videoEl.current, stream)
        const track = stream.getVideoTracks()[0]
        setTorchSupported(!!(track?.getCapabilities?.() as TorchCapabilities | undefined)?.torch)
        setState('ready')
      })
      .catch((e: DOMException) => {
        if (!cancelled) setState(e.name === 'NotAllowedError' ? 'denied' : 'unavailable')
      })
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  // <video> 每次掛上畫面（例如從確認頁回到相機）都重新接上鏡頭
  const videoRef = useCallback((el: HTMLVideoElement | null) => {
    videoEl.current = el
    if (el && streamRef.current) attach(el, streamRef.current)
  }, [])

  const setTorch = useCallback(async (on: boolean) => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }).catch(() => {})
    setTorchOn(on)
  }, [])

  return { videoRef, videoEl, state, torchSupported, torch, setTorch }
}
