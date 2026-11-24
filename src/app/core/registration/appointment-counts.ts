export interface AppointmentDayCount {
  date: string;
  appointments: number;
  visited: number;
  notVisited: number;
}

export function appointmentCounts(payload: unknown): AppointmentDayCount[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  const rows = (payload as { app_count?: unknown }).app_count;
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows.flatMap((row) => {
    if (!row || typeof row !== 'object') {
      return [];
    }
    const record = row as Record<string, unknown>;
    const date = typeof record['date'] === 'string' ? record['date'] : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return [];
    }
    return [
      {
        date,
        appointments: count(record['appointments']),
        visited: count(record['visited']),
        notVisited: count(record['not_visited']),
      },
    ];
  });
}

function count(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
