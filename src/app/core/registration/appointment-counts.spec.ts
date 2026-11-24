import { appointmentCounts } from './appointment-counts';

describe('appointment counts', () => {
  it('reads the hospital calendar rows', () => {
    expect(
      appointmentCounts({
        app_count: [
          { date: '2026-11-02', appointments: '64', visited: '1', not_visited: '63' },
          { date: '2026-11-24', appointments: '56', visited: '18', not_visited: '38' },
        ],
      }),
    ).toEqual([
      { date: '2026-11-02', appointments: 64, visited: 1, notVisited: 63 },
      { date: '2026-11-24', appointments: 56, visited: 18, notVisited: 38 },
    ]);
  });
});
