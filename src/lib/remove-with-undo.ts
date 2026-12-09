import { toast } from 'sonner'
import type { RemovedItem } from './types'

/** 移除後給 4 秒復原 */
export function toastRemoved(record: RemovedItem | null, restore: (r: RemovedItem) => void) {
  if (!record) return
  toast(`${record.name} ${record.reason === 'eaten' ? '吃完了' : '丟掉了'}`, {
    duration: 4000,
    action: { label: '復原', onClick: () => restore(record) },
  })
}
