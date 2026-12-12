import { PageShell } from '@/ui';
import { EntryDoors } from './EntryDoors';
import { HeroFilm } from './HeroFilm';
import { Intro } from './Intro';
import { LandingSections } from './landing/LandingSections';
import { ViewDemo } from './ViewDemo';

/**
 * `/`: the way in (docs/19-frontend-reference.md, section 5). The film at the top, whole, then
 * what the product does and the three ways in (EntryDoors), one screen tall by itself.
 */
export function RoleEntry() {
  return (
    <PageShell area="neutral" register="stage" width="wide" className="flex flex-col !px-0 !pb-0 !pt-0">
      <HeroFilm />
      <EntryDoors />
      <LandingSections />
      <ViewDemo />
      <Intro />
    </PageShell>
  );
}
