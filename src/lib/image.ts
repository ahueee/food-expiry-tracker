import type { ImageInput } from './recognize'

/** 長邊 1600px：日期小字還讀得清楚，上傳時間和費用又壓得低（模型也會把大圖縮到這附近）。 */
const MAX_SIDE = 1600

export interface Photo {
  input: ImageInput
  /** 縮圖預覽用的 data URL */
  preview: string
}

function encode(source: CanvasImageSource, width: number, height: number): Photo {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
  return { input: { base64: dataUrl.split(',')[1], mediaType: 'image/jpeg' }, preview: dataUrl }
}

export function photoFromVideo(video: HTMLVideoElement): Photo {
  return encode(video, video.videoWidth, video.videoHeight)
}

export async function photoFromFile(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    return encode(bitmap, bitmap.width, bitmap.height)
  } finally {
    bitmap.close()
  }
}
