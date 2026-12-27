import { buildDemoSessions, DEMO_ID_PREFIX, isDemoSession } from '../demoSessions';
import {
  aggregateByProject,
  aggregateDaily,
  aggregateHourly,
  focusedThisWeek,
} from '../sessionStore';

const NOW = new Date(2026, 9, 8, 13, 0).getTime();
const PROJECTS = ['thesis', 'jobs', 'moving'];
const DAY_MS = 24 * 60 * 60 * 1000;

describe('demo focus sessions', () => {
  const sessions = buildDemoSessions({ now: NOW, projectIds: PROJECTS });

  beforeAll(() => {
    // aggregateByProject and focusedThisWeek read the clock themselves.
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });
  afterAll(() => jest.restoreAllMocks());

  it('is the same history every time', () => {
    expect(buildDemoSessions({ now: NOW, projectIds: PROJECTS })).toEqual(sessions);
  });

  it('stays inside the twelve weeks the heatmap shows, and never in the future', () => {
    expect(sessions.length).toBeGreaterThan(40);
    for (const s of sessions) {
      expect(s.endedAt).toBeLessThanOrEqual(NOW);
      expect(s.endedAt).toBeGreaterThan(NOW - 84 * DAY_MS);
      expect(s.durationSec).toBeGreaterThan(0);
      expect(isDemoSession(s)).toBe(true);
    }
    expect(new Set(sessions.map((s) => s.id)).size).toBe(sessions.length);
    expect(sessions.every((s) => s.id.startsWith(DEMO_ID_PREFIX))).toBe(true);
  });

  it('never overlaps two sessions', () => {
    const sorted = [...sessions].sort((a, b) => a.endedAt - b.endedAt);
    for (let i = 1; i < sorted.length; i++) {
      const start = sorted[i].endedAt - sorted[i].durationSec * 1000;
      expect(start).toBeGreaterThanOrEqual(sorted[i - 1].endedAt);
    }
  });

  it('reads as a habit forming: clearly more active days in the last month than the first', () => {
    // Summed over several seeds, so the trend is the generator's and not one lucky sequence's.
    let first = 0;
    let last = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
      const daily = aggregateDaily(
        buildDemoSessions({ now: NOW, projectIds: PROJECTS, seed }),
        84,
        NOW
      );
      last += daily.slice(0, 28).filter((d) => d.focusMinutes > 0).length;
      first += daily.slice(56, 84).filter((d) => d.focusMinutes > 0).length;
    }
    expect(last / first).toBeGreaterThan(1.4);
  });

  it('peaks in the working day and gives every project some time', () => {
    const hourly = aggregateHourly(sessions, 14, NOW);
    const peak = hourly.reduce((best, h) => (h.focusMinutes > best.focusMinutes ? h : best));
    expect(peak.hour).toBeGreaterThanOrEqual(9);
    expect(peak.hour).toBeLessThanOrEqual(17);
    const byProject = aggregateByProject(sessions);
    for (const id of PROJECTS) expect(byProject.get(id) ?? 0).toBeGreaterThan(0);
    expect(focusedThisWeek(sessions)).toBeGreaterThan(0);
  });
});
