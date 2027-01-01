import { placeById, specialDay } from './data';
import { openNow } from './hours';
import { weekday } from './time';
import type { Place } from '../data/schema';

const IDS = ['shady-lane', 'mila', 'deltanos', 'quinta', 'dewmini'];

/** Проверенные кафе рядом с отелем, открытые в этот день и час. */
export function foodHints(date: string, time: string): Place[] {
  const [h, m] = time.split(':').map(Number);
  const poya = !!specialDay(date);
  return IDS.map((id) => placeById.get(id)).filter((p): p is Place => !!p)
    .filter((p) => !(poya && p.id === 'dewmini') && openNow(p.hours, weekday(date), h * 60 + m + 30) === true)
    .slice(0, 4);
}
