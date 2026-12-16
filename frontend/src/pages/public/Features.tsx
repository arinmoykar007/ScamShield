import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Container } from '../../components/ui/layout/Layout';
import { Button } from '../../components/ui/buttons';
import { featureHero, features } from './content';
import { ActionLink } from '../../layouts/PublicLayout';

function Preview({ item }: { item: (typeof features)[number] }) {
  const [expanded, toggle] = useState(false);
  return (
    <div className="public-card feature-example">
      <small>{item.name}</small>
      <div className="example-input">
        {item.table ? (
          <table>
            <thead>
              <tr>
                {item.table[0].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.table.slice(1).map((row) => (
                <tr key={row[0]}>
                  {row.map((x) => (
                    <td key={x}>{x}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          item.input
        )}
      </div>
      <Button appearance="primary" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
        {item.action}
      </Button>
      <div className="answer">
        <h3>{item.result}</h3>
        <p>{item.detail}</p>
        {expanded && (
          <p role="status">
            Sample only. Live tools are unavailable.{' '}
            <Link to="/how-it-works" className="site-link">
              How it works
            </Link>
          </p>
        )}
      </div>
      <p className="caption">{item.caption}</p>
    </div>
  );
}
export function Features() {
  return (
    <>
      <section className="public-band intro">
        <Container>
          <small>{featureHero[0]}</small>
          <h1>{featureHero[1]}</h1>
          <p>{featureHero[2]}</p>
          <ActionLink to="#scanners">Explore scanner features</ActionLink>
        </Container>
      </section>
      {features.map((item, i) => (
        <section
          key={item.name}
          className="public-band feature"
          id={i === 0 ? 'scanners' : undefined}
          tabIndex={-1}
        >
          <Container>
            <div className="feature-copy">
              <small>{item.k}</small>
              <h2>{item.title}</h2>
              <p>{item.desc}</p>
            </div>
            <Preview item={item} />
          </Container>
        </section>
      ))}
    </>
  );
}
