import { useId, useState } from 'react'
import { DaysLeft } from '@/components/days-left'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { addDays, addMonths, daysBetween, formatDate, parseDateInput, todayISO, type ISODate } from '@/lib/dates'
import { LOCATION_LABEL, type Location } from '@/lib/types'

export interface FormValue {
  name: string
  expiry: ISODate | null
  location: Location
}

interface Props {
  value: FormValue
  onChange: (v: FormValue) => void
  /** 日期來源說明：「包裝上的日期」「推估：冷藏約 14 天」 */
  dateNote?: string | null
  autoFocus?: 'name' | 'date'
}

const LOCATIONS = Object.keys(LOCATION_LABEL) as Location[]

export function ItemForm({ value, onChange, dateNote, autoFocus }: Props) {
  const id = useId()
  const today = todayISO()
  const [dateText, setDateText] = useState(value.expiry ? formatDate(value.expiry) : '')
  const [dateError, setDateError] = useState(false)

  // 外部改了日期（辨識結果、換存放位置重算）就同步輸入框
  const [syncedExpiry, setSyncedExpiry] = useState(value.expiry)
  if (value.expiry !== syncedExpiry) {
    setSyncedExpiry(value.expiry)
    if (value.expiry && parseDateInput(dateText, today) !== value.expiry) {
      setDateText(formatDate(value.expiry))
      setDateError(false)
    }
  }

  const setExpiry = (iso: ISODate) => {
    setDateText(formatDate(iso))
    setDateError(false)
    onChange({ ...value, expiry: iso })
  }

  const onDateText = (text: string) => {
    setDateText(text)
    const parsed = parseDateInput(text, today)
    setDateError(!!text.trim() && !parsed)
    onChange({ ...value, expiry: parsed })
  }

  const quick: [string, ISODate][] = [
    ['3 天', addDays(today, 3)],
    ['1 週', addDays(today, 7)],
    ['1 個月', addMonths(today, 1)],
    ['半年', addMonths(today, 6)],
    ['1 年', addMonths(today, 12)],
  ]
  const quickValue = quick.find(([, iso]) => iso === value.expiry)?.[1] ?? ''

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>品名</FieldLabel>
        <Input
          id={`${id}-name`}
          name="name"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          placeholder="例如：鮮奶…"
          autoComplete="off"
          enterKeyHint="next"
          autoFocus={autoFocus === 'name'}
        />
      </Field>

      <Field data-invalid={dateError || undefined}>
        <FieldLabel htmlFor={`${id}-date`}>到期日</FieldLabel>
        <div className="flex items-center gap-3">
          <Input
            id={`${id}-date`}
            name="expiry"
            className="tabular-nums"
            value={dateText}
            onChange={(e) => onDateText(e.target.value)}
            placeholder="例如 2027/3/1…"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={dateError || undefined}
            aria-describedby={`${id}-date-help`}
            autoFocus={autoFocus === 'date'}
          />
          {value.expiry && !dateError && <DaysLeft days={daysBetween(today, value.expiry)} />}
        </div>
        {dateError ? (
          <FieldError id={`${id}-date-help`} role="alert">看不懂這個日期，例如 2027/3/1 或 115.3.1</FieldError>
        ) : (
          dateNote && <FieldDescription id={`${id}-date-help`}>{dateNote}</FieldDescription>
        )}
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={2}
          value={quickValue}
          onValueChange={(iso) => iso && setExpiry(iso)}
          aria-label="快速選擇到期日"
          className="flex-wrap"
        >
          {quick.map(([label, iso]) => (
            <ToggleGroupItem key={label} value={iso}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldTitle id={`${id}-loc`}>存放</FieldTitle>
        <ToggleGroup
          type="single"
          variant="outline"
          value={value.location}
          onValueChange={(loc) => loc && onChange({ ...value, location: loc as Location })}
          aria-labelledby={`${id}-loc`}
          className="w-full"
        >
          {LOCATIONS.map((loc) => (
            <ToggleGroupItem key={loc} value={loc} className="flex-1">
              {LOCATION_LABEL[loc]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
    </FieldGroup>
  )
}
