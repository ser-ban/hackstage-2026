import { Link } from 'react-router-dom';
import { APP_NAME } from '@shared/constants';
import { Button, PageShell, Surface } from '@/ui';

const copy = {
  headline: 'Choose a side.',
  brandTitle: 'Brand',
  brandBody: 'Write a brief, see who fits, send an offer.',
  brandAction: 'Open as brand',
  inboxTitle: 'Inbox',
  inboxBody: 'Receive offers, check the price, answer.',
  inboxAction: 'Open the inbox',
  studioAction: 'For labels: song studio',
} as const;

/** `/`: the role entry, two choices, and the link to the song studio. */
export function RoleEntry() {
  return (
    <PageShell area="neutral" width="narrow">
      <p className="m-0 text-label text-fg-3">{APP_NAME}</p>
      <h1 className="display-wide m-0 mt-2 text-display text-fg-1">{copy.headline}</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <Surface level={2} className="flex flex-col gap-3">
          <h2 className="m-0 text-h2">{copy.brandTitle}</h2>
          <p className="m-0 text-body-lg text-fg-2">{copy.brandBody}</p>
          <Button asChild size="lg" className="mt-3 self-start">
            <Link to="/brand">{copy.brandAction}</Link>
          </Button>
        </Surface>
        <Surface level={2} className="flex flex-col gap-3">
          <h2 className="m-0 text-h2">{copy.inboxTitle}</h2>
          <p className="m-0 text-body-lg text-fg-2">{copy.inboxBody}</p>
          <Button asChild size="lg" variant="ghost" className="mt-3 self-start">
            <Link to="/inbox">{copy.inboxAction}</Link>
          </Button>
        </Surface>
      </div>
      <Button asChild variant="quiet" className="mt-6 self-start">
        <Link to="/studio">{copy.studioAction}</Link>
      </Button>
    </PageShell>
  );
}
