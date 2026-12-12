import type { ReactNode } from 'react';
import { Chip } from '@/ui';
import { copy } from './copy';
import { AdminPicture, InfluencerPicture, MetricsPicture, TemplatesPicture, UgcPicture } from './pictures';
import { Reveal } from './Reveal';

const c = copy.how;

const CORE_PICTURES: Record<(typeof c.core)[number]['key'], ReactNode> = {
  metrics: <MetricsPicture />,
  admin: <AdminPicture />,
  templates: <TemplatesPicture />,
};
const EXTRA_PICTURES: Record<(typeof c.extras)[number]['key'], ReactNode> = {
  ugc: <UgcPicture />,
  influencers: <InfluencerPicture />,
};

/**
 * How it works: the three pieces of core functionality (docs/18-dna.md section 3) and the two
 * bolt-on extras (section 4). A tile is a picture, who it is for and two or three words; the
 * small tags are the contents the DNA lists for it.
 */
export function HowItWorks() {
  return (
    <section className="ld-section" aria-labelledby="ld-how-title">
      <Reveal as="h2" mode="self" id="ld-how-title" className="ld-title">
        {c.title}
      </Reveal>
      <Reveal className="ld-core">
        {c.core.map((tile) => (
          <article key={tile.key} className="ld-tile lift-1">
            <div className="ld-tile-pic">{CORE_PICTURES[tile.key]}</div>
            <p className="ld-tile-who">{tile.who}</p>
            <h3 className="ld-tile-title">{tile.title}</h3>
            <ul className="ld-tile-marks">
              {tile.marks.map((mark) => (
                <li key={mark}>
                  <Chip size="lg">{mark}</Chip>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </Reveal>
      <Reveal className="ld-extras-block">
        <p className="ld-extras-key">{c.boltOn}</p>
        <div className="ld-extras">
          {c.extras.map((tile) => (
            <article key={tile.key} className="ld-tile ld-tile-extra lift-1">
              <div className="ld-tile-pic">{EXTRA_PICTURES[tile.key]}</div>
              <div className="min-w-0">
                <p className="ld-tile-who">{tile.who}</p>
                <h3 className="ld-tile-title">{tile.title}</h3>
                {tile.note ? <p className="ld-tile-note">{tile.note}</p> : null}
              </div>
            </article>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
