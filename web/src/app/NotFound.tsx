import { Link } from 'react-router-dom';
import { Button, EmptyState, PageShell } from '@/ui';

export function NotFound() {
  return (
    <PageShell area="neutral" width="narrow">
      <EmptyState
        title="There is no page at this address."
        action={
          <Button asChild variant="ghost">
            <Link to="/">Back to the start</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
