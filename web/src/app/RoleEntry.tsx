import { Link } from 'react-router-dom';
import { APP_NAME } from '@shared/constants';
import { Button, PageShell, Surface } from '@/ui';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill. The positioning is decision B1.
const copy = {
  positioning: `${APP_NAME} takes a brand's brief to a booked deal with a Romanian artist or creator in minutes.`,
  brandTitle: 'I am a brand',
  brandBody: 'Write a brief, then send offers to the artists and creators who fit.',
  brandAction: 'Write a brief',
  managerTitle: 'I manage talent',
  managerBody: 'Each offer arrives in one inbox, set against your rate card.',
  managerAction: 'Open the inbox',
  studioTitle: 'For labels: song studio',
  studioBody: 'Pick a song and get three clip concepts creators can film with it.',
  studioAction: 'Open the studio',
  example: 'Example data. Fictional profiles.',
} as const;

const entries = [
  { to: '/brand', title: copy.brandTitle, body: copy.brandBody, action: copy.brandAction, primary: true },
  { to: '/inbox', title: copy.managerTitle, body: copy.managerBody, action: copy.managerAction, primary: false },
  { to: '/studio', title: copy.studioTitle, body: copy.studioBody, action: copy.studioAction, primary: false },
] as const;

/** `/`: the role entry. The product, what it does in one line, and the three ways in. */
export function RoleEntry() {
  return (
    <PageShell area="neutral">
      <div className="flex flex-col gap-10 pt-4 md:pt-10">
        <header className="flex flex-col gap-4">
          <h1 className="display-wide m-0 text-display text-fg-1">{APP_NAME}</h1>
          <p className="m-0 max-w-[880px] text-h2 font-[520] text-fg-2">{copy.positioning}</p>
        </header>
        <div className="grid gap-6 md:grid-cols-3">
          {entries.map((entry) => (
            <Surface key={entry.to} level={2} as="section" className="flex flex-col gap-3">
              <h2 className="m-0 text-h2 text-fg-1">{entry.title}</h2>
              <p className="m-0 text-body-lg text-fg-2">{entry.body}</p>
              <Button asChild size="lg" variant={entry.primary ? 'ink' : 'ghost'} className="mt-auto max-w-full self-start">
                <Link to={entry.to}>{entry.action}</Link>
              </Button>
            </Surface>
          ))}
        </div>
        <p className="m-0 text-body text-fg-3">{copy.example}</p>
      </div>
    </PageShell>
  );
}
