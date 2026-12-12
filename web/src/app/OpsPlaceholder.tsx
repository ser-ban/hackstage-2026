import { EmptyState, PageShell } from '@/ui';

/** `/ops`: bare placeholder until the ops page lands. */
export function OpsPlaceholder() {
  return (
    <PageShell area="neutral" width="narrow">
      <h1 className="m-0 text-h1">Ops</h1>
      <EmptyState title="The ops page is not built yet." />
    </PageShell>
  );
}
