import { ui } from '../../../locales/ui';
import { useId, type ReactNode } from 'react';
import './layout.css';

type Content = { children: ReactNode };
type Gap = 'section' | 'card' | 'field' | 'auth' | 'public' | 'large' | 'tight';

export function Container({
  variant = 'public',
  children,
}: Content & { variant?: 'public' | 'auth' }) {
  return (
    <div className="sl-container" data-container={variant}>
      {children}
    </div>
  );
}
export function Stack({ gap = 'section', children }: Content & { gap?: Gap }) {
  return (
    <div className="sl-stack" data-gap={gap}>
      {children}
    </div>
  );
}
export function Row({ children, spread = false }: Content & { spread?: boolean }) {
  return (
    <div className="sl-row" data-spread={spread}>
      {children}
    </div>
  );
}
export function PageHeader({
  title,
  description,
  actions,
  lang,
  heading: Heading = 'h2',
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  lang?: string;
  heading?: 'h1' | 'h2';
}) {
  return (
    <header>
      <Row spread>
        <div lang={lang} className="sl-heading">
          <Heading className="ss-type-heading-h2">{ui(title)}</Heading>
          {description && (
            <p className="ss-type-body-small text-ss-text-secondary">{ui(description)}</p>
          )}
        </div>
        {actions}
      </Row>
    </header>
  );
}
export function Section({
  title,
  actions,
  children,
}: Content & { title: string; actions?: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <Stack gap="field">
        <Row spread>
          <h3 id={id} className="ss-type-heading-h3">
            {title}
          </h3>
          {actions}
        </Row>
        {children}
      </Stack>
    </section>
  );
}
export function Grid({ children }: Content) {
  return <div className="sl-grid">{children}</div>;
}
export function CardGroup({ children, wide = false }: Content & { wide?: boolean }) {
  return (
    <div className="sl-cards" data-wide={wide}>
      {children}
    </div>
  );
}
export function ContentArea({ label, children }: Content & { label: string }) {
  return (
    <div className="sl-area" role="region" aria-label={label} tabIndex={0}>
      <Stack>{children}</Stack>
    </div>
  );
}
export function AuthPanels({ brand, children }: Content & { brand: ReactNode }) {
  return (
    <div className="sl-auth">
      <div>{brand}</div>
      <div>
        <Container variant="auth">{children}</Container>
      </div>
    </div>
  );
}
