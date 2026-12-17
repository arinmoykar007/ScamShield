import { createContext, useContext, useState } from 'react';
import type { Notice } from '../../components/ui/navigation/Notifications';
import { localOperations } from '../../services/local';
import type { Admin } from '../../pages/admin/model';
import type { Scan, Input } from './analysis';

export function createRepository(seed = false, operations = localOperations) {
  const rows = seed ? operations.fixtures(Date.now()) : [];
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
    member: operations.memberState(seed),
    admin: undefined as Admin | undefined,
    notices,
    next: 1049,
    liveResult: undefined as import('../../services/analysis').Result | undefined,
    current: undefined as Scan | undefined,
    draft: undefined as Input | undefined,
    language: '',
    plans: {} as Record<string, string[]>,
    feedback: {} as Record<string, string>,
  };
}
export function useRepository(operations = localOperations) {
  const [data, set] = useState(() => createRepository(false, operations));
  const { rows, notices, current } = data;
  function reset(seed: boolean, admin = false) {
    set({
      ...createRepository(seed, operations),
      admin: admin ? operations.seedAdmin() : undefined,
    });
  }
  function patch(changes: Partial<typeof data>) {
    set((old) => ({ ...old, ...changes }));
  }
  function read(id?: string) {
    patch({ notices: notices.map((n) => (!id || id === n.id ? { ...n, unread: false } : n)) });
  }
  function save(current: Scan | undefined) {
    if (!current || rows.some((r) => r.id === current.id) || current.status === 'Failed') return;
    patch({
      rows: [current, ...rows],
      notices: !data.member.preferences.web[
        current.severity === 'High' || current.severity === 'Critical' ? 1 : 0
      ]
        ? notices
        : [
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
  function finishScan(result: Scan, language: string) {
    patch({ current: result, language, next: data.next + 1, draft: undefined });
    if (
      data.member.preferences.history &&
      (result.status === 'Completed' || result.status === 'Partial')
    )
      save(result);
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
  return {
    ...data,
    analyse: operations.analyse,
    applyAction: operations.applyAction,
    patch,
    reset,
    finishScan,
    save: () => save(current),
    remove,
    bookmark,
    read,
  };
}
export const ScanContext = createContext<ReturnType<typeof useRepository> | null>(null);
export function useScans() {
  const value = useContext(ScanContext);
  if (!value) throw Error('Missing scan repository');
  return value;
}
