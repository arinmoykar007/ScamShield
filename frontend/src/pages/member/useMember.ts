import { useEffect, useState } from 'react';
import { useScans } from '../../features/scans/repository';
import type { Member } from './model';
export function useMember() {
  const { member, patch, notices } = useScans();
  function update(
    change: Partial<Member>,
    notification?: { channel: number; title: string; description: string },
  ) {
    const send = notification && member.preferences.web[notification.channel];
    patch({
      member: { ...member, ...change },
      ...(send
        ? {
            notices: [
              {
                id: 'member-' + crypto.randomUUID(),
                title: notification.title,
                description: notification.description,
                icon: 'Bell' as const,
                unread: true,
              },
              ...notices,
            ],
          }
        : {}),
    });
  }
  return { ...member, update };
}
export function usePreview(file?: File) {
  const [url, set] = useState('');
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    const timer = setTimeout(() => set(src), 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(src);
    };
  }, [file]);
  return file ? url || undefined : undefined;
}
