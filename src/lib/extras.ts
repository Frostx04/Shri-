/** Необязательные шаги, которые пользователь сам добавляет в день (хранятся в локальном прогрессе и синхронизируются). */
import type { DayPlan, Step } from '../data/schema';
import { get, K } from './store';

export interface ExtraOption {
  id: 'yoga';
  label: string;
  dates: Record<string, { hint?: string }>;
  step: Step;
}

export const extraOptions: ExtraOption[] = [
  {
    id: 'yoga',
    label: 'Йога утром',
    dates: {
      // Только утра, где 7:00–8:30 ни с чем не пересекается (14.03 — черепахи в 7:30, 21.03 — крокодилы на рассвете).
      '2027-03-17': {},
      '2027-03-20': {},
      '2027-03-22': { hint: 'Пойя — буддийский праздник, медитация в тему' },
      '2027-03-23': {},
    },
    step: { time: '07:00', placeId: 'rukshan-yoga', title: 'Йога утром', kind: 'activity', transport: 'tuktuk', durationMin: 90 },
  },
];

export const extrasForDate = (date: string) => extraOptions.filter((o) => date in o.dates);

/** День с добавленными шагами, отсортированными по времени (порядок исходных шагов сохраняется). */
export function withExtras(day: DayPlan, isOn: (date: string, id: string) => boolean = (d, id) => !!get<boolean>(K.extra(d, id))): DayPlan {
  const add = extrasForDate(day.date).filter((o) => isOn(day.date, o.id)).map((o) => o.step);
  if (!add.length) return day;
  const steps = [...add.map((s) => ({ s, o: -1 })), ...day.steps.map((s, i) => ({ s, o: i }))]
    .sort((a, b) => a.s.time.localeCompare(b.s.time) || a.o - b.o)
    .map((x) => x.s);
  return { ...day, steps };
}
