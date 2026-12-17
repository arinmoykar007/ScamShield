import { analyse, fixtures } from '../features/scans/analysis';
import { applyAction, seedAdmin } from '../pages/admin/model';
import { memberState } from '../pages/member/model';
import { createDemoService } from './demo';

// Synchronous domain operations used by the existing session repository.
// These are local functions, not a partial implementation of the remote API.
export const localOperations = { analyse, fixtures, memberState, seedAdmin, applyAction };

export function createServices(
  config: { mode?: string; baseUrl?: string } = {
    mode: import.meta.env.VITE_SERVICE_MODE,
    baseUrl: import.meta.env.VITE_API_BASE_URL,
  },
) {
  if ((config.mode !== undefined && config.mode !== 'mock') || config.baseUrl !== undefined) {
    throw new Error(
      'Only mock services are available. Set VITE_SERVICE_MODE=mock and leave VITE_API_BASE_URL unset.',
    );
  }
  return { auth: createDemoService(), operations: localOperations };
}
