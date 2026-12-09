import { Badge } from '@/components/ui/badge'
import { daysLeftLabel, urgencyOf } from '@/lib/dates'

const VARIANT = { expired: 'destructive', urgent: 'destructive', soon: 'outline', ok: 'secondary' } as const

export function DaysLeft({ days }: { days: number }) {
  return (
    <Badge variant={VARIANT[urgencyOf(days)]} className="tabular-nums">
      {daysLeftLabel(days)}
    </Badge>
  )
}
