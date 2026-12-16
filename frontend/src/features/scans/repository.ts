import { createContext, useContext, useState } from 'react';
import type { Notice } from '../../components/ui/navigation/Notifications';
import { fixtures, type Scan, type Input } from './analysis';

export function createRepository(seed = false) {
  const rows = seed ? fixtures(Date.now()) : [];
  const notices: Notice[] = seed
    ? [
        {
          id: 'SS-1048',
          title: 'Scan completed',
          description: 'Your example email scan is ready to review.',
          icon: 'ShieldCheck',
          unread: true,
        },
        {
          id: 'report',
          title: 'Report received',
          description: 'Example only · A fictional community report is awaiting moderation.',
          icon: 'Flag',
          unread: false,
        },
      ]
    : [];
  return {
    rows,
    notices,
    next: 1049,
    current: undefined as Scan | undefined,
    draft: undefined as Input | undefined,
    language: '',
    plans: {} as Record<string, string[]>,
    feedback: {} as Record<string, string>,
  };
}
export function useRepository() {
  const [data, set] = useState(() => createRepository());
  const { rows, notices, current } = data;
  function reset(seed: boolean) {
    set(createRepository(seed));
  }
  function patch(changes: Partial<typeof data>) {
    set((old) => ({ ...old, ...changes }));
  }
  function read(id?: string) {
    patch({ notices: notices.map((n) => (!id || id === n.id ? { ...n, unread: false } : n)) });
  }
  function save() {
    if (!current || rows.some((r) => r.id === current.id) || current.status === 'Failed') return;
    patch({
      rows: [current, ...rows],
      notices: [
        {
          id: current.id,
          title: 'Scan saved',
          description: current.id + ' · ' + current.input.kind + ' added to this session.',
          icon: 'History',
          unread: true,
        },
        ...notices,
      ],
    });
  }
  function remove(ids: string[]) {
    const plans = { ...data.plans };
    ids.forEach((id) => delete plans[id]);
    const feedback = { ...data.feedback };
    ids.forEach((id) => delete feedback[id]);
    patch({
      plans,
      feedback,
      draft: undefined,
      rows: rows.filter((r) => !ids.includes(r.id)),
      current: current && ids.includes(current.id) ? undefined : current,
      notices: notices.filter((n) => !ids.includes(n.id)),
    });
  }
  function bookmark(ids: string[], value: boolean) {
    patch({ rows: rows.map((r) => (ids.includes(r.id) ? { ...r, bookmarked: value } : r)) });
  }
  return { ...data, patch, reset, save, remove, bookmark, read };
}
export const ScanContext = createContext<ReturnType<typeof useRepository> | null>(null);
export function useScans() {
  const value = useContext(ScanContext);
  if (!value) throw Error('Missing scan repository');
  return value;
}
