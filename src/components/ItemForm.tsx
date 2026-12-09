import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  addDays, addMonths, daysBetween, daysLeftLabel, formatDate, parseDateInput, todayISO, urgencyOf,
  type ISODate,
} from '../lib/dates';
import { LOCATION_LABEL, type Location } from '../lib/types';
import { C, URGENCY_COLOR } from '../theme';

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

export function ItemForm({ value, onChange, dateNote, autoFocusName, autoFocusDate }: Props) {
  const today = todayISO();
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

  const base = today;
  const quick: [string, ISODate][] = [
    ['3 天', addDays(base, 3)],
    ['1 週', addDays(base, 7)],
    ['1 個月', addMonths(base, 1)],
    ['半年', addMonths(base, 6)],
    ['1 年', addMonths(base, 12)],
  ];

  const left = value.expiry ? daysBetween(today, value.expiry) : null;

  return (
    <View style={{ gap: 18 }}>
      <View>
        <Text style={s.label}>品名</Text>
        <TextInput
          style={s.input}
          value={value.name}
          onChangeText={(name) => onChange({ ...value, name })}
          placeholder="例如：鮮奶"
          placeholderTextColor="#B5B2AA"
          autoFocus={autoFocusName}
          returnKeyType="done"
        />
      </View>

      <View>
        <View style={s.labelRow}>
          <Text style={s.label}>到期日</Text>
          {dateNote ? <Text style={s.note}>{dateNote}</Text> : null}
        </View>
        <View style={s.dateRow}>
          <TextInput
            style={[s.input, { flex: 1 }, dateError && { borderColor: URGENCY_COLOR.urgent }]}
            value={dateText}
            onChangeText={onDateText}
            placeholder="2027/3/1"
            placeholderTextColor="#B5B2AA"
            keyboardType="numbers-and-punctuation"
            autoFocus={autoFocusDate}
            returnKeyType="done"
          />
          {left !== null && (
            <Text style={[s.left, { color: URGENCY_COLOR[urgencyOf(left)] }]}>{daysLeftLabel(left)}</Text>
          )}
        </View>
        <View style={s.chips}>
          {quick.map(([label, iso]) => (
            <Pressable
              key={label}
              style={[s.chip, value.expiry === iso && s.chipOn]}
              onPress={() => {
                setDateText(formatDate(iso));
                setDateError(false);
                onChange({ ...value, expiry: iso });
              }}
            >
              <Text style={[s.chipText, value.expiry === iso && s.chipTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View>
        <Text style={s.label}>存放</Text>
        <View style={s.segment}>
          {(Object.keys(LOCATION_LABEL) as Location[]).map((loc) => (
            <Pressable
              key={loc}
              style={[s.seg, value.location === loc && s.segOn]}
              onPress={() => onChange({ ...value, location: loc })}
            >
              <Text style={[s.segText, value.location === loc && s.segTextOn]}>{LOCATION_LABEL[loc]}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, color: C.sub, marginBottom: 6, fontWeight: '600' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  note: { fontSize: 12, color: C.sub },
  input: {
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 17, color: C.text,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  left: { fontSize: 15, fontWeight: '600', minWidth: 76, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: C.chip },
  chipOn: { backgroundColor: C.primary },
  chipText: { fontSize: 14, color: C.text },
  chipTextOn: { color: C.primaryText },
  segment: { flexDirection: 'row', backgroundColor: C.chip, borderRadius: 12, padding: 3 },
  seg: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segOn: { backgroundColor: C.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segText: { fontSize: 15, color: C.sub },
  segTextOn: { color: C.text, fontWeight: '600' },
});
