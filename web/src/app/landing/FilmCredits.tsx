import { useState } from 'react';
import { Dialog } from '@/ui';
import { copy } from './copy';
import { useFilmCredits } from './data';

const c = copy.closing;

/**
 * What the film used, in a small dialog opened from the footer. A placeholder until the list is
 * supplied: it reads `/hero/credits.json` (`{ title?, note?, items: [{ label, detail?, url? }] }`)
 * and renders nothing, not even its link, while that file is absent or empty.
 */
export function FilmCredits() {
  const credits = useFilmCredits();
  const [open, setOpen] = useState(false);
  if (!credits.data) return null;
  const { title, note, items } = credits.data;
  return (
    <>
      <button type="button" className="ld-foot-link press" onClick={() => setOpen(true)}>
        {c.credits}
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={title ?? c.creditsTitle} description={note ?? undefined} size="md">
        <ul className="ld-credits">
          {items.map((item) => (
            <li key={`${item.label}-${item.detail ?? ''}`}>
              <span className="ld-credits-label">{item.label}</span>
              {item.detail ? <span className="ld-credits-detail">{item.detail}</span> : null}
              {item.url ? (
                <a href={item.url} target="_blank" rel="noreferrer noopener" className="ld-credits-url">
                  {item.url.replace(/^https?:\/\//i, '')}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
