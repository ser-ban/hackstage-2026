import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { inboxPath } from '@/features/inbox/view';
import { Button } from '@/ui';
import { copy } from './copy';
import { FilmCredits } from './FilmCredits';
import { Reveal } from './Reveal';

const c = copy.closing;

/**
 * The close: three ways into the live product, the same targets and the same words as the role
 * cards at the top of the page, then the footer line.
 */
export function Closing() {
  return (
    <>
      <section className="ld-section ld-closing" aria-labelledby="ld-try-title">
        <Reveal as="h2" mode="self" id="ld-try-title" className="ld-closing-title">
          {c.title}
        </Reveal>
        <Reveal className="ld-closing-actions">
          <Button asChild size="lg" iconRight={<ArrowRight aria-hidden="true" />}>
            <Link to="/brand">{c.brand}</Link>
          </Button>
          <Button asChild variant="ghost" size="lg" iconRight={<ArrowRight aria-hidden="true" />}>
            <Link to="/inbox">{c.manager}</Link>
          </Button>
          <Button asChild variant="ghost" size="lg" iconRight={<ArrowRight aria-hidden="true" />}>
            <Link to={inboxPath('independent')}>{c.creator}</Link>
          </Button>
        </Reveal>
      </section>
      <footer className="ld-foot">
        <span className="ld-foot-lockup">{c.lockup}</span>
        <span className="ld-foot-note">{c.note}</span>
        <FilmCredits />
      </footer>
    </>
  );
}
