import { ui } from '../../locales/ui';
import { fields, validateEditor } from './validation';
import { useDecision } from './useDecision';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextArea, TextField } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Panel, Note, Go, Row, Button, Pick } from '../member/Shared';
import { useAdmin } from './useAdmin';
import { categories, type Entry } from './model';
import { Facts, Listing } from './Controls';
export function Library({ practice }: { practice: boolean }) {
  const { records } = useAdmin();
  const [topic, set] = useState('');
  const items = records.learning.filter(
    (r) => (r.fields?.Type !== 'Lesson') === practice && (!topic || r.category === topic),
  );
  return (
    <>
      <Row>
        {practice ? (
          <>
            <Go primary to="/admin/learning/quiz">
              Create quiz
            </Go>
            <Go to="/admin/learning/scenario">Create scenario</Go>
            <Go to="/admin/learning">Learning content</Go>
          </>
        ) : (
          <>
            <Go primary to="/admin/learning/new">
              Create lesson
            </Go>
            <Go to="/admin/learning/practice">Quiz & simulator</Go>
          </>
        )}
        {topic && (
          <Button appearance="outline" onClick={() => set('')}>
            All topics
          </Button>
        )}
      </Row>
      {!practice && !topic ? (
        <div className="scan-pair">
          {categories.map((c) => (
            <Panel title={c} key={c}>
              <p>
                {items.filter((r) => r.category === c && r.status === 'Published').length} published
                · {items.filter((r) => r.category === c && r.status === 'Draft').length} drafts
              </p>
              <Button onClick={() => set(c)}>Manage content</Button>
            </Panel>
          ))}
        </div>
      ) : null}
      <Listing section="learning" rows={items} />
    </>
  );
}
const options: Record<string, string[]> = {
  Difficulty: ['Beginner', 'Intermediate'],
  Language: ['English', 'Hindi', 'Bengali'],
  Classification: ['Suspicious', 'Likely genuine', 'Not sure'],
};
const labels: Record<string, string> = {
  Weight: 'Risk contribution (1–100)',
  Condition: 'Detection condition',
  Minutes: 'Reading time (minutes)',
  Answers: 'Answers (one per line)',
  Correct: 'Correct answer number',
  Content: 'Lesson content',
  Input: 'Fictional input',
  Indicators: 'Warning indicators',
};
export function Editor({ entry, kind }: { entry?: Entry; kind: string }) {
  const d = useDecision(),
    nav = useNavigate(),
    { records } = useAdmin();
  const rule = kind === 'Rule',
    section = rule ? 'rules' : 'learning',
    back = '/admin/' + section + (['Quiz', 'Scenario'].includes(kind) ? '/practice' : '');
  const [name, set] = useState(entry?.name ?? ''),
    [category, select] = useState(entry?.category ?? (rule ? 'All scanners' : categories[0])),
    [f, edit] = useState<Record<string, string>>(
      entry?.fields ?? Object.fromEntries(fields[kind].map((k) => [k, options[k]?.[0] ?? ''])),
    ),
    [preview, show] = useState(false),
    [dirty, change] = useState(false),
    [cancel, ask] = useState(false),
    [sample, test] = useState('Your account will close unless you act now');
  const match = sample.toLowerCase().includes(f.Condition?.trim().toLowerCase());
  const [invalid, setInvalid] = useState<{ field: string; message: string }>();
  function validate() {
    const message = validateEditor(kind, name, f);
    if (!message) return true;
    const field = !name.trim()
      ? 'name'
      : (fields[kind].find((k) => !f[k]?.trim()) ??
        (rule ? 'Weight' : kind === 'Lesson' ? 'Minutes' : 'Answers'));
    setInvalid({ field, message });
    document.getElementById('editor-' + field)?.focus();
    return false;
  }
  function binding(field: string) {
    return { id: 'editor-' + field, error: invalid?.field === field ? invalid.message : undefined };
  }
  function reset() {
    setInvalid(undefined);
    change(true);
    show(false);
    d.warn('');
  }
  function save(action: string, status: string) {
    if (!validate()) return;
    if (rule && status !== 'Draft' && status !== 'Disabled' && (!preview || !match))
      return d.warn('Test a matching fictional sample before submitting.');
    const id = entry?.id ?? (rule ? 'RL-' : 'LC-') + (1000 + records[section].length);
    d.request(
      {
        section,
        action,
        entry: { id, name: name.trim(), category, status, fields: { ...f, Type: kind } },
      },
      back,
    );
  }
  return (
    <>
      <Panel title={rule ? 'Rule configuration' : kind + ' editor'}>
        <Row>
          <TextField
            required
            {...binding('name')}
            label={kind + ' name'}
            value={name}
            maxLength={90}
            onChange={(e) => {
              set(e.target.value);
              reset();
            }}
          />
          <Pick
            label={rule ? 'Supported scanners' : 'Category'}
            options={
              rule
                ? ['All scanners', 'Message / Email', 'Email', 'Message', 'Screenshot', 'URL']
                : categories
            }
            value={category}
            set={(v) => {
              select(v);
              reset();
            }}
          />
        </Row>
        {fields[kind].map((k) => {
          const value = f[k] ?? '',
            label = labels[k] ?? k;
          const update = (v: string) => {
            edit({ ...f, [k]: v });
            reset();
          };
          return options[k] ? (
            <Pick key={k} label={label} options={options[k]} value={value} set={update} />
          ) : ['Content', 'Input', 'Answers', 'Feedback'].includes(k) ? (
            <TextArea
              key={k}
              {...binding(k)}
              required
              label={label}
              value={value}
              maxLength={3000}
              onChange={(e) => update(e.target.value)}
            />
          ) : (
            <TextField
              key={k}
              {...binding(k)}
              required
              label={label}
              value={value}
              maxLength={240}
              onChange={(e) => update(e.target.value)}
            />
          );
        })}
        {rule && (
          <TextField
            label="Fictional sample"
            value={sample}
            onChange={(e) => {
              test(e.target.value);
              show(false);
            }}
          />
        )}
        <p>
          {ui('Status')} · {ui(entry?.status ?? 'Draft')} ·{' '}
          {ui('Plain text only. No live publication or scoring changes.')}
        </p>
        <Row>
          <Button
            appearance="secondary"
            onClick={() => {
              d.warn('');
              show(validate());
            }}
          >
            {rule ? 'Test rule' : 'Preview'}
          </Button>
        </Row>
        {preview &&
          (rule ? (
            <Note title="Test result">
              <span role="status">
                {match ? ui('Matched · {{points}} points', { points: f.Weight }) : ui('No match')} ·{' '}
                {ui('Literal text comparison only.')}
              </span>
            </Note>
          ) : (
            <Facts items={{ Title: name, ...f }} />
          ))}
        {d.field}
        <Row spread={rule}>
          <Button onClick={() => save('Save draft', 'Draft')}>Save draft</Button>
          {rule ? (
            <>
              {entry?.status === 'Pending' ? (
                <Button onClick={() => save('Approve rule', 'Active')}>Approve rule</Button>
              ) : (
                <Button onClick={() => save('Submit for approval', 'Pending')}>
                  Submit for approval
                </Button>
              )}
              {entry?.status === 'Active' && (
                <Button
                  appearance="destructiveOutline"
                  onClick={() => save('Disable rule', 'Disabled')}
                >
                  Disable rule
                </Button>
              )}
            </>
          ) : (
            <Button onClick={() => save('Publish ' + kind, 'Published')}>Publish</Button>
          )}
          <Button appearance="secondary" onClick={() => (dirty ? ask(true) : nav(back))}>
            Cancel
          </Button>
        </Row>
        {d.feedback}
      </Panel>
      {cancel && (
        <Dialog
          copy={{
            title: 'Unsaved changes',
            description: 'Discard changes and return to the library?',
            cancel: 'Keep editing',
            confirm: 'Discard changes',
            destructive: true,
          }}
          onCancel={() => ask(false)}
          onConfirm={() => nav(back)}
        />
      )}
    </>
  );
}
