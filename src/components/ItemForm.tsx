import { DaysLeft } from '@/components/DaysLeft';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  addDays, addMonths, daysBetween, formatDate, parseDateInput, todayISO, type ISODate,
} from '@/lib/dates';
import { LOCATION_LABEL, type Location } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useId, useState } from 'react';
import { View } from 'react-native';

export interface FormValue {
  name: string;
  expiry: ISODate | null;
  location: Location;
}

interface Props {
  value: FormValue;
  onChange: (v: FormValue) => void;
  /** 日期旁的小標：例如「包裝上的日期」「推估」 */
  dateNote?: string | null;
  autoFocusName?: boolean;
  autoFocusDate?: boolean;
}

const LOCATIONS = Object.keys(LOCATION_LABEL) as Location[];

export function ItemForm({ value, onChange, dateNote, autoFocusName, autoFocusDate }: Props) {
  const today = todayISO();
  const id = useId();
  const [dateText, setDateText] = useState(value.expiry ? formatDate(value.expiry) : '');
  const [dateError, setDateError] = useState(false);

  // 外部改日期（例如辨識結果）時同步輸入框
  const [syncedExpiry, setSyncedExpiry] = useState(value.expiry);
  if (value.expiry !== syncedExpiry) {
    setSyncedExpiry(value.expiry);
    if (value.expiry && parseDateInput(dateText, today) !== value.expiry) {
      setDateText(formatDate(value.expiry));
      setDateError(false);
    }
  }

  const onDateText = (t: string) => {
    setDateText(t);
    const parsed = parseDateInput(t, today);
    setDateError(!!t.trim() && !parsed);
    onChange({ ...value, expiry: parsed });
  };

  const quick: [string, ISODate][] = [
    ['3 天', addDays(today, 3)],
    ['1 週', addDays(today, 7)],
    ['1 個月', addMonths(today, 1)],
    ['半年', addMonths(today, 6)],
    ['1 年', addMonths(today, 12)],
  ];

  const left = value.expiry ? daysBetween(today, value.expiry) : null;

  return (
    <View className="gap-6">
      <View className="gap-2">
        <Label nativeID={`${id}-name`}>品名</Label>
        <Input
          aria-labelledby={`${id}-name`}
          className="h-11 text-base"
          value={value.name}
          onChangeText={(name) => onChange({ ...value, name })}
          placeholder="例如：鮮奶…"
          autoFocus={autoFocusName}
          autoComplete="off"
          returnKeyType="done"
        />
      </View>

      <View className="gap-2">
        <View className="flex-row items-baseline justify-between">
          <Label nativeID={`${id}-date`}>到期日</Label>
          {dateNote ? <Text variant="muted" className="text-xs">{dateNote}</Text> : null}
        </View>
        <View className="flex-row items-center gap-3">
          <Input
            aria-labelledby={`${id}-date`}
            aria-invalid={dateError}
            className={cn('h-11 flex-1 text-base tabular-nums', dateError && 'border-destructive')}
            value={dateText}
            onChangeText={onDateText}
            placeholder="例如 2027/3/1…"
            keyboardType="numbers-and-punctuation"
            inputMode="numeric"
            autoComplete="off"
            autoFocus={autoFocusDate}
            returnKeyType="done"
          />
          {left !== null && <DaysLeft days={left} />}
        </View>
        {dateError && <Text role="alert" className="text-sm text-destructive">看不懂這個日期，例如 2027/3/1 或 115.3.1</Text>}
        <View className="flex-row flex-wrap gap-2 pt-1">
          {quick.map(([label, iso]) => {
            const on = value.expiry === iso;
            return (
              <Button
                key={label}
                variant={on ? 'default' : 'outline'}
                size="sm"
                className="h-9 rounded-full px-3.5"
                aria-pressed={on}
                onPress={() => {
                  setDateText(formatDate(iso));
                  setDateError(false);
                  onChange({ ...value, expiry: iso });
                }}
              >
                <Text>{label}</Text>
              </Button>
            );
          })}
        </View>
      </View>

      <View className="gap-2">
        <Label nativeID={`${id}-loc`}>存放</Label>
        <ToggleGroup
          aria-labelledby={`${id}-loc`}
          type="single"
          variant="outline"
          value={value.location}
          onValueChange={(v) => v && onChange({ ...value, location: v as Location })}
          className="w-full"
        >
          {LOCATIONS.map((loc, i) => (
            <ToggleGroupItem
              key={loc}
              value={loc}
              isFirst={i === 0}
              isLast={i === LOCATIONS.length - 1}
              className="h-11 flex-1"
              accessibilityLabel={LOCATION_LABEL[loc]}
            >
              <Text>{LOCATION_LABEL[loc]}</Text>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </View>
    </View>
  );
}
