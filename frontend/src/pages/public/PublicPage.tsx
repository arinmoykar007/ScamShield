import { ui } from '../../locales/ui';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { PublicId } from '../../routes/manifest';
import { Container } from '../../components/ui/layout/Layout';
import { Icon } from '../../components/shared/brand/Icon';
import { BrandLogo } from '../../components/shared/brand/BrandLogo';
import type { IconName } from '../../components/shared/brand/icons';
import { SearchField } from '../../components/ui/forms';
import { ActionLink } from '../../layouts/PublicLayout';
import { sections, contents, articles, type Band } from './content';
import { Contact, Quiz, Questions } from './Interactive';
import { Features } from './Features';

const symbols: IconName[][] = [
  ['ShieldCheck', 'Lock', 'CircleCheck'],
  ['MessageSquare', 'Mail', 'Image', 'Link'],
  ['Upload', 'ScanLine', 'ShieldCheck'],
  ['TriangleAlert', 'ChartNoAxesColumn'],
  ['ShieldCheck', 'CircleCheck'],
  ['Flag', 'Users'],
  ['Mail', 'ShieldAlert', 'BookOpen'],
  [],
  ['Lock', 'ShieldCheck'],
];
function Landing() {
  const { t, i18n } = useTranslation();
  return (
    <section className="landing">
      <Container>
        <div className="pitch">
          <small>{ui('SMARTER SCAM AWARENESS')}</small>
          <h1 lang={i18n.language}>{t('title')}</h1>
          <p>
            {ui(
              'Identify suspicious messages, emails, screenshots and links. Understand warning signs and know what to do next.',
            )}
          </p>
          <ActionLink to="/scan">{ui('Start a scan')}</ActionLink>
          <p className="caption">
            {ui('Risk indicators are guidance, not a guarantee of safety.')}
          </p>
        </div>
        <article className="public-card analysis">
          <small>{ui('ILLUSTRATIVE ANALYSIS')}</small>
          <h3 lang="en">Your account will be blocked. Verify your details immediately.</h3>
          <strong>76 / 100 · {ui('High risk indicators')}</strong>
          <div className="risk-line" aria-hidden />
          <div>
            {ui('Warning indicators')}
            <ul>
              <li>{ui('Urgency and pressure')}</li>
              <li>{ui('Request for sensitive details')}</li>
            </ul>
          </div>
          <b>{ui('Verify the sender independently before responding.')}</b>
        </article>
      </Container>
    </section>
  );
}

function Policy() {
  return (
    <>
      <section className="public-band">
        <Container>
          <div className="policy">
            <nav aria-label="On this page">
              <h2>{ui(contents[0])}</h2>
              {contents.slice(1).map((c, i) => (
                <Link key={c} to={'#policy-' + i}>
                  {c}
                </Link>
              ))}
            </nav>
            <div>
              {articles.map(([tag, title, body], i) => (
                <article key={tag} tabIndex={-1} id={'policy-' + i}>
                  <small>{tag}</small>
                  <h2>{ui(title)}</h2>
                  <p>{ui(body)}</p>
                  {i === 6 && (
                    <Link className="site-link" to="/contact">
                      Contact &amp; Support
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>
      <aside className="reminder">
        <Container>
          <BrandLogo variant="symbol" height={64} decorative />
          <div>
            <h2>{ui('Protect your information before you submit.')}</h2>
            <p>
              {ui(
                'Remove sensitive details and use official channels for suspected financial fraud.',
              )}
            </p>
          </div>
        </Container>
      </aside>
    </>
  );
}

function Cards({ band, id, index }: { band: Band; id: PublicId; index: number }) {
  return band.rows?.map((row, r) => (
    <div className="public-row" key={r}>
      {row.map((values, j) => {
        const [tag, title, desc] = values.length === 3 ? values : ['', ...values];
        const icon = id === 'home' ? symbols[index]?.[j] : undefined;
        const body = (
          <>
            {icon && (
              <div className="tile">
                <Icon name={icon} size={24} />
              </div>
            )}
            {tag && <small>{tag}</small>}
            <h3>{ui(title)}</h3>
            <p>{ui(desc)}</p>
          </>
        );
        if (id === 'help' && !index)
          return (
            <Link key={title} className="public-card" to={'#topic-' + (j + 1)}>
              {body}
            </Link>
          );
        return (
          <article key={title} className="public-card">
            {body}
            {id === 'help' && j === 0 && (
              <ActionLink to="/contact">{ui('Contact support')}</ActionLink>
            )}
          </article>
        );
      })}
    </div>
  ));
}
export default function PublicPage({ id }: { id: PublicId }) {
  const [query, setQuery] = useState('');
  if (id === 'features') return <Features />;
  const q = query.trim().toLowerCase();
  const matches = (b: Band) =>
    b.questions?.filter((pair) => [b.title, ...pair].join(' ').toLowerCase().includes(q));
  return (
    <>
      {id === 'home' && <Landing />}
      {sections[id].map((b, i) => {
        const hero = id !== 'home' && !i,
          questions = matches(b);
        return (
          <section
            key={b.title}
            id={'topic-' + i}
            tabIndex={-1}
            className={'public-band ' + (hero ? 'intro ' : '') + (b.questions ? 'faq-band' : '')}
            style={{ backgroundColor: '#' + b.tint }}
          >
            <Container>
              <small>{b.k}</small>
              {hero ? <h1>{ui(b.title)}</h1> : <h2>{ui(b.title)}</h2>}
              <p>{ui(b.desc)}</p>
              {id === 'help' && hero && (
                <>
                  <SearchField
                    label="Search help"
                    placeholder="Search help articles and frequently asked questions"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onSearchValue={setQuery}
                  />
                  <output>
                    {sections.help.reduce((sum, x) => sum + (matches(x)?.length ?? 0), 0)} matching
                    questions
                  </output>
                </>
              )}
              <Cards band={b} id={id} index={i} />
              {b.steps && (
                <div className="public-card steps">
                  {b.steps.slice(0, -1).map((x) => (
                    <div key={x}>{x}</div>
                  ))}
                  <p className="caption">{b.steps.at(-1)}</p>
                </div>
              )}
              {b.preview && (
                <div className="public-card preview-copy">
                  <h3>{ui(b.preview[0])}</h3>
                  {b.preview.slice(1).map((x) => (
                    <p key={x}>{ui(x)}</p>
                  ))}
                </div>
              )}
              {questions &&
                (questions.length ? (
                  <Questions
                    key={q}
                    items={questions}
                    open={!!q || id === 'home' || id === 'process'}
                  />
                ) : (
                  <p>{ui('No matching questions in this topic.')}</p>
                ))}
              {id === 'awareness' && i === 5 && <Quiz />}
              {id === 'contact' && i === 1 && <Contact />}
            </Container>
          </section>
        );
      })}
      {id === 'privacy' && <Policy />}
    </>
  );
}
