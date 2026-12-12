import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, PageShell, Surface } from '@/ui';

// The dot grid of the stage pages, here centred on the card: it fades out before the edges of its box.
const dots = {
  zIndex: 0,
  inset: '-24px -220px',
  maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 30%, transparent 100%)',
  WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 30%, transparent 100%)',
} as const;

export function NotFound() {
  return (
    // The card sits at the centre of the window: the bar above and the footer below are the same height.
    <PageShell area="neutral" width="narrow" register="stage" className="flex flex-col items-center justify-center py-6">
      <div className="relative flex w-full items-center justify-center py-24">
        <div aria-hidden="true" className="tex-dots" style={dots} />
        <Surface level={2} padding="lg" className="rise relative w-full max-w-[440px]">
          <EmptyState
            className="py-1"
            icon={<Compass />}
            title="There is no page at this address."
            action={
              <Button asChild variant="ghost" iconLeft={<ArrowLeft />}>
                <Link to="/">Back to the start</Link>
              </Button>
            }
          />
        </Surface>
      </div>
    </PageShell>
  );
}
