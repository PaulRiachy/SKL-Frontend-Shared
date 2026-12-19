// The backend lists every school day and marks the ones nobody took a roll call for as `notRecorded`.
import { recordedDays } from '../screens/AttendanceScreen';

it('leaves out days without a roll call', () => {
  const days = [
    { date: '2026-12-19', status: 'present' as const },
    { date: '2026-12-18', status: 'late' as const },
    { date: '2026-12-17', status: 'notRecorded' as const },
  ];
  expect(recordedDays(days).map(d => d.date)).toEqual(['2026-12-19', '2026-12-18']);
});
