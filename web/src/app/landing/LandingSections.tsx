import { AuthoritySection } from './AuthoritySection';
import { ClipStrip } from './ClipStrip';
import { Closing } from './Closing';
import { DemoFilmSection } from './DemoFilm';
import { HowItWorks } from './HowItWorks';
import { Sides } from './Sides';
import { WhatItIs } from './WhatItIs';
import './landing.css';

/**
 * `/`, under the doors: the product explained by scrolling (docs/18-dna.md). What it is, drawn;
 * what each side gets; Authority; the demo film; how it works; a strip of generated clips; the
 * ways in. Each part is a `section` with an `h2`; the page's one `h1` is the doors' headline.
 * The look is the entry page's (docs/07-design.md, docs/19-frontend-reference.md): its edge, its
 * capital titles, raised panels, one accent, and its motion rules.
 */
export function LandingSections() {
  return (
    <div className="ld">
      <WhatItIs />
      <Sides />
      <AuthoritySection />
      <DemoFilmSection />
      <HowItWorks />
      <ClipStrip />
      <Closing />
    </div>
  );
}
