// A push means the server has something new (no polling, ARCHITECTURE §5): refetch the feed, the badges, Home and
// the module the push is about.
import type { QueryClient } from '@tanstack/react-query';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { routeForTarget } from '../../navigation/linking';
import type { ParsedPush } from './payload';

type Module = keyof typeof endpoints;

/** Drawer key → endpoint module, where the names differ. */
const MODULE_OF: Record<string, Module> = {
  examTimetable: 'exams',
  messages: 'messaging',
  news: 'announcements',
  settings: 'config',
};

const isModule = (key: string): key is Module => key in endpoints;

export async function refreshAfterPush(client: QueryClient, push?: ParsedPush): Promise<void> {
  const key = routeForTarget(push?.target)?.name;
  const mod = key ? MODULE_OF[key] ?? (isModule(key) ? key : undefined) : undefined;
  await Promise.all(
    [qk.notifications.all, qk.config.badgesAll(), qk.home.all, ...(mod ? [[mod]] : [])].map(queryKey =>
      client.invalidateQueries({ queryKey }),
    ),
  );
}
