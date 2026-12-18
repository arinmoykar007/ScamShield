import { languageLabel } from '../locales/languages';
import { useState, useEffect, useRef, type ReactNode, type InputHTMLAttributes } from 'react';
import type { z } from 'zod';
import { ui } from '../locales/ui';
import { Button, Row } from '../pages/member/Shared';
import { failure, get, type Query } from '../services/live';
import '../features/scans/scans.css';
import '../pages/member/member.css';
import './controls.css';

export function Field({
  label,
  options,
  multiline,
  name,
  required = true,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  label: string;
  options?: readonly string[];
  multiline?: boolean;
}) {
  return (
    <label className="connected-field">
      {ui(label)}
      {options ? (
        <select
          name={name}
          required={required}
          defaultValue={props.defaultValue}
          disabled={props.disabled}
        >
          {options.map((v) => (
            <option key={v} value={v}>
              {ui(name === 'siteLanguage' || name === 'language' ? languageLabel(v) : v)}
            </option>
          ))}
        </select>
      ) : multiline ? (
        <textarea
          name={name}
          required={required}
          defaultValue={props.defaultValue}
          maxLength={props.maxLength ?? 2000}
        />
      ) : (
        <input
          name={name}
          type={name.toLowerCase().includes('password') ? 'password' : 'text'}
          required={props.type === 'checkbox' ? false : required}
          {...props}
        />
      )}
    </label>
  );
}
export function Task({
  title,
  children,
  submit,
  cancel = false,
}: {
  title: string;
  children?: ReactNode;
  submit: (values: Record<string, string>, signal: AbortSignal) => Promise<unknown>;
  cancel?: boolean;
}) {
  const [pending, set] = useState(false),
    [message, notify] = useState(''),
    [error, show] = useState('');
  const ref = useRef<AbortController | null>(null);
  useEffect(() => () => ref.current?.abort(), []);
  return (
    <form
      className="connected-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
        const c = new AbortController();
        ref.current = c;
        set(true);
        show('');
        notify('');
        try {
          const value = await submit(data, c.signal);
          if (value !== false) {
            notify(typeof value === 'string' ? value : 'Saved');
            form
              .querySelectorAll<HTMLInputElement>('input[type=password]')
              .forEach((f) => (f.value = ''));
          }
        } catch (e) {
          show(failure(e));
        } finally {
          set(false);
        }
      }}
    >
      <fieldset disabled={pending}>
        {children}
        <Button type="submit">{ui(title)}</Button>
      </fieldset>
      {pending && <p role="status">{ui('Processing…')}</p>}
      {pending && cancel && (
        <Button appearance="outline" onClick={() => ref.current?.abort()}>
          Cancel
        </Button>
      )}
      {error && <p role="alert">{ui(error)}</p>}
      {message && <p role="status">{ui(message)}</p>}
    </form>
  );
}
type ResourceProps<T> = {
  path: string;
  schema: z.ZodType<T>;
  query?: Query;
  children: (data: T, reload: () => void) => ReactNode;
};
function FetchView<T>({ path, schema, query, children }: ResourceProps<T>) {
  const [data, set] = useState<T>(),
    [error, show] = useState(''),
    [version, bump] = useState(0);
  const params = JSON.stringify(query ?? {});
  useEffect(() => {
    const c = new AbortController();
    void get(path, schema, JSON.parse(params), c.signal)
      .then((v) => {
        if (!c.signal.aborted) set(v);
      })
      .catch((e) => {
        if (!c.signal.aborted) show(failure(e));
      });
    return () => c.abort();
  }, [path, schema, params, version]);
  function reload() {
    show('');
    set(undefined);
    bump((v) => v + 1);
  }
  return error ? (
    <div role="alert">
      {ui(error)} <Button onClick={reload}>Retry</Button>
    </div>
  ) : data === undefined ? (
    <p role="status">{ui('Loading…')}</p>
  ) : (
    children(data, reload)
  );
}
export function Resource<T>(props: ResourceProps<T>) {
  return <FetchView key={props.path + JSON.stringify(props.query)} {...props} />;
}
export function Pager({
  data,
  go,
}: {
  data: { page: number; pageSize: number; total: number };
  go: (p: number) => void;
}) {
  return data.total ? (
    <Row>
      <Button appearance="outline" disabled={data.page === 1} onClick={() => go(data.page - 1)}>
        Previous
      </Button>
      {data.page} / {Math.ceil(data.total / data.pageSize)}
      <Button
        appearance="outline"
        disabled={data.page * data.pageSize >= data.total}
        onClick={() => go(data.page + 1)}
      >
        Next
      </Button>
    </Row>
  ) : (
    <p>{ui('No results found')}</p>
  );
}
