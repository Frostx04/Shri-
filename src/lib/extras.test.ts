import { describe, it, expect } from 'vitest';
import { withExtras, extrasForDate, extraOptions } from './extras';
import { addMinutes } from './time';
import { dayByDate, placeById } from './data';

describe('йога утром', () => {
  it('доступна только в 4 дня, в Пойю — подсказка', () => {
    expect(extrasForDate('2027-03-17').map((o) => o.id)).toEqual(['yoga']);
    expect(extrasForDate('2027-03-14')).toEqual([]);
    expect(extrasForDate('2027-03-22')[0].dates['2027-03-22'].hint).toMatch(/Пойя/);
  });
  it('не пересекается с шагами дня', () => {
    for (const o of extraOptions)
      for (const date of Object.keys(o.dates)) {
        const end = addMinutes(o.step.time, o.step.durationMin ?? 0);
        const clash = dayByDate.get(date)!.steps.find((s) => s.time >= o.step.time && s.time < end);
        expect(clash, `${date}: ${clash?.title}`).toBeUndefined();
      }
  });
  it('место существует', () => {
    expect(placeById.get('rukshan-yoga')?.category).toBe('yoga');
  });
  it('добавляет шаг 7:00 первым и не трогает план без отметки', () => {
    const day = dayByDate.get('2027-03-17')!;
    expect(withExtras(day, () => false)).toBe(day);
    const d = withExtras(day, () => true);
    expect(d.steps).toHaveLength(day.steps.length + 1);
    expect(d.steps[0]).toMatchObject({ time: '07:00', placeId: 'rukshan-yoga', durationMin: 90, transport: 'tuktuk' });
    expect(day.steps[0].placeId).not.toBe('rukshan-yoga');
  });
});
