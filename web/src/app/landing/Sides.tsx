import type { ReactNode } from 'react';
import { cn } from '@/lib';
import { copy } from './copy';
import { ClipThroughConsent, InboxAccept, OneForFifty } from './pictures';
import { Reveal } from './Reveal';

function Side({ title, picture, gets, columns = false }: { title: string; picture: ReactNode; gets: readonly string[]; columns?: boolean }) {
  return (
    <article className="ld-side lift-1">
      <div className="ld-side-pic">{picture}</div>
      <h3 className="ld-side-title">{title}</h3>
      <ul className={cn('ld-gets', columns && 'ld-gets-two')}>
        {gets.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </article>
  );
}

/**
 * What each side gets: three panels, the lists of docs/18-dna.md section 2 word for word, and one
 * picture per panel that carries its idea (one against fifty, a clip through a consent switch, an
 * inbox row accepted). No sentence explains them.
 */
export function Sides() {
  return (
    <section className="ld-section" aria-labelledby="ld-sides-title">
      <Reveal as="h2" mode="self" id="ld-sides-title" className="ld-title">
        {copy.sidesTitle}
      </Reveal>
      <Reveal className="ld-sides">
        <Side title={copy.sides.brands.title} picture={<OneForFifty />} gets={copy.sides.brands.gets} />
        <Side title={copy.sides.creators.title} picture={<ClipThroughConsent />} gets={copy.sides.creators.gets} columns />
        <Side title={copy.sides.management.title} picture={<InboxAccept />} gets={copy.sides.management.gets} />
      </Reveal>
    </section>
  );
}
