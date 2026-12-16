import { createContext, useContext } from 'react';
import type { Session, AuthService } from '../services/demo';
export const SessionContext = createContext<{
  session: Session;
  update: (session: Session, newAccount?: boolean) => void;
  service: AuthService;
} | null>(null);
export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw Error('Missing session provider');
  return context;
}
