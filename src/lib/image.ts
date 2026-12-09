import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageInput } from './recognize';

/**
 * 縮到長邊約 1600px 再上傳：日期小字還讀得清楚，又能把上傳時間和費用壓低。
 * （模型本身也會把大圖縮到這個尺寸附近，傳更大只是浪費流量。）
 */
export async function prepareImage(uri: string, width: number, height: number): Promise<ImageInput> {
  const landscape = width > height;
  const context = ImageManipulator.manipulate(uri, landscape ? { maxWidth: 1600 } : { maxHeight: 1600 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  if (!saved.base64) throw new Error('no base64');
  return { base64: saved.base64, mediaType: 'image/jpeg' };
}
