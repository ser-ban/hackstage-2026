import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState, PageShell, Surface } from '@/ui';

export function NotFound() {
  return (
    <PageShell area="neutral" width="narrow" register="stage" className="flex flex-col justify-center pb-24">
      <Surface level={2} padding="lg" className="rise mx-auto w-full max-w-[440px]">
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
    </PageShell>
  );
}
