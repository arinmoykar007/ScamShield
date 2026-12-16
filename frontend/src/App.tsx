import { lazy, Suspense } from 'react';

const Showcase = import.meta.env.DEV
  ? lazy(() => import('./pages/design-system/Foundations'))
  : null;

export default function App() {
  return Showcase ? (
    <Suspense fallback={<p role="status">Loading design system…</p>}>
      <Showcase />
    </Suspense>
  ) : (
    <main>
      <h1>ScamShield</h1>
    </main>
  );
}
