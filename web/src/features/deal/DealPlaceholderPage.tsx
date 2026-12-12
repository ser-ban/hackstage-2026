import { EXAMPLE_BRAND } from '@/app/example-brand';
import { EmptyState, PageShell } from '@/ui';
import { copy } from './copy';

/** Placeholder for the booking summary; replaced by INBOX. */
export function DealPlaceholderPage() {
  return (
    <PageShell area="brand" identity={{ name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact }}>
      <h1 className="m-0 text-h1">{copy.placeholderTitle}</h1>
      <EmptyState title={copy.placeholderBody} />
    </PageShell>
  );
}
