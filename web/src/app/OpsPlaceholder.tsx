import { Wrench } from 'lucide-react';
import { EmptyState, Overline, PageShell, Surface } from '@/ui';

/** `/ops`: bare placeholder until the ops page lands. */
export function OpsPlaceholder() {
  return (
    <PageShell area="neutral" width="narrow">
      <header className="flex flex-col gap-1 pb-5">
        <Overline>Operations</Overline>
        <h1 className="m-0 text-h1">Ops</h1>
      </header>
      <Surface level={1}>
        <EmptyState className="py-2" icon={<Wrench />} title="The ops page is not built yet." />
      </Surface>
    </PageShell>
  );
}
