import { isSameDay, reminderTimes } from '../reminderTimes';

const at = (hour: number, minute = 0) => new Date(2027, 0, 14, hour, minute);
const offered = (now: Date) =>
  reminderTimes(now).map(({ kind, at: moment }) => {
    const date = new Date(moment);
    return `${kind} ${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  });

describe('reminderTimes', () => {
  it('offers later today, the evening and tomorrow during the day', () => {
    expect(offered(at(14, 42))).toEqual(['soon 14 15:45', 'evening 14 20:00', 'morning 15 10:00']);
  });

  it('does not offer an evening that is about to start', () => {
    expect(offered(at(18, 45))).toEqual(['soon 14 19:45', 'morning 15 10:00']);
  });

  it('never offers the night', () => {
    expect(offered(at(21, 30))).toEqual(['morning 15 10:00']);
  });

  it('takes the coming morning as the next one, after midnight too', () => {
    expect(offered(at(2, 10))).toEqual(['morning 14 10:00']);
  });

  it('is always ahead', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const now = at(hour, 59);
      for (const { at: moment } of reminderTimes(now)) {
        expect(moment).toBeGreaterThan(now.getTime());
      }
    }
  });
});

it('tells today from tomorrow by the calendar, not by hours', () => {
  expect(isSameDay(at(23, 59).getTime(), at(0).getTime())).toBe(true);
  expect(isSameDay(new Date(2027, 0, 15, 0, 1).getTime(), at(23, 59).getTime())).toBe(false);
});
