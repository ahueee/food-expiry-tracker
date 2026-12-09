import type { Urgency } from './lib/dates';

export const C = {
  bg: '#F6F5F2',
  card: '#FFFFFF',
  text: '#1C1C1A',
  sub: '#77756F',
  line: '#E7E5E0',
  primary: '#2F6B4F',
  primaryText: '#FFFFFF',
  chip: '#ECEAE5',
};

export const URGENCY_COLOR: Record<Urgency, string> = {
  expired: '#B42318',
  urgent: '#E5484D',
  soon: '#E08A00',
  ok: '#2F9E5B',
};
