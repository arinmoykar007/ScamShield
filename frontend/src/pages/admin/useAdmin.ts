import { useSession } from '../../context/session';
import { useScans } from '../../features/scans/repository';
import { applyAction, type Change } from './model';
export function useAdmin() {
  const { admin, patch } = useScans();
  const { session } = useSession();
  if (!admin || session.stage !== 'active' || session.role !== 'admin')
    throw Error('Restricted workspace');
  function commit(change: Change) {
    if (!admin || !navigator.onLine) throw Error('Unavailable');
    const next = applyAction(admin, session, change, Date.now());
    if (next === admin) throw Error('Restricted');
    patch({ admin: next });
  }
  return { ...admin, commit };
}
