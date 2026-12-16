import type { ReactNode } from 'react';
export function WorkspaceFrame({
  side,
  bar,
  children,
}: {
  side: ReactNode;
  bar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="sg-shell">
      {side}
      <div className="sg-main">
        {bar}
        {children}
      </div>
    </div>
  );
}
