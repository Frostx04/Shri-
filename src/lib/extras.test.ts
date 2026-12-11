import { describe, it, expect } from 'vitest';
import { withExtras, extrasForDate } from './extras';
import { dayByDate, placeById } from './data';

describe('йога утром', () => {
  it('доступна только в 4 дня', () => {
    expect(extrasForDate('2027-03-14').map((o) => o.id)).toEqual(['yoga']);
    expect(extrasForDate('2027-03-15')).toEqual([]);
    expect(extrasForDate('2027-03-21')[0].dates['2027-03-21'].hint).toMatch(/Пойя/);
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
