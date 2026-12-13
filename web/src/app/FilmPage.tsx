import { PageShell } from '@/ui';
import { DemoFilmSection } from './landing/DemoFilm';
import './entry.css';
import './landing/landing.css';

/**
 * `/film`: the recorded walkthrough by itself, for a link that goes straight to it. The same
 * player and chapters as the section "See it work" on `/`.
 */
export function FilmPage() {
  return (
    <PageShell area="neutral" register="stage" width="wide" className="flex flex-col !px-0 !pb-0 !pt-0">
      <div className="ld">
        <DemoFilmSection />
      </div>
    </PageShell>
  );
}
