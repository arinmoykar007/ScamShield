import { useId } from 'react';
import type { FieldProps } from './Field';
export function useField(
  { id, description, error, success, 'aria-describedby': external }: FieldProps,
  counter?: string,
) {
  const generated = useId();
  const key = id ?? generated;
  return {
    id: key,
    'aria-describedby':
      [external, (description || error || success || counter) && key + '-feedback']
        .filter(Boolean)
        .join(' ') || undefined,
    'aria-invalid': error !== undefined || undefined,
  };
}
