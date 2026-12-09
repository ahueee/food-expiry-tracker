import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { daysLeftLabel, urgencyOf } from '@/lib/dates';
import { cn } from '@/lib/utils';

/** 剩餘天數：過期／3 天內用紅底，7 天內琥珀色，其餘灰字 */
export function DaysLeft({ days, className }: { days: number; className?: string }) {
  const u = urgencyOf(days);
  const label = daysLeftLabel(days);
  if (u === 'expired' || u === 'urgent') {
    return (
      <Badge variant="destructive" className={className}>
        <Text className="tabular-nums">{label}</Text>
      </Badge>
    );
  }
  return (
    <Text className={cn('text-sm tabular-nums', u === 'soon' ? 'font-medium text-warning' : 'text-muted-foreground', className)}>
      {label}
    </Text>
  );
}
