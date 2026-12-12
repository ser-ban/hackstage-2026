import { Link } from 'react-router-dom';
import { APP_NAME } from '@shared/constants';
import { useField } from '@/lib';
import { Button, PageShell, Surface } from '@/ui';
import { MatchField } from '@/viz';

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

/**
 * `/`: the role entry. The product, what it does in one line, the three ways in, and under them
 * the match visual at rest: one dot per profile in the data, with its count line.
 */
export function RoleEntry() {
  const field = useField();
  return (
    <PageShell area="neutral" className="flex flex-col">
      <div className="flex flex-col gap-7">
        <header className="flex flex-col gap-3">
          <h1 className="display-wide m-0 text-display text-fg-1">{APP_NAME}</h1>
          <p className="m-0 text-h2 font-[520] text-fg-2">{copy.positioning}</p>
        </header>
        <div className="relative z-10 grid gap-6 md:grid-cols-3">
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
        <p className="m-0 text-body text-fg-3 sm:hidden">{copy.example}</p>
      </div>
      {/* The Field at rest fills what is left of the page, edge to edge, and starts a little behind the
          entries. It takes no pointer. Its count line is bottom left; the example line shares that row. */}
      <div className="pointer-events-none relative -mx-4 -mb-8 -mt-8 min-h-[240px] flex-1 max-sm:mt-2 md:-mx-8">
        <div className="absolute inset-0">
          <MatchField status="idle" field={field.data} candidates={null} winnerIds={null} />
        </div>
        <p className="absolute bottom-5 right-4 z-10 m-0 hidden text-body text-fg-3 sm:block md:right-8">{copy.example}</p>
      </div>
    </PageShell>
  );
}
