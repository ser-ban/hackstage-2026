import { Clapperboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOffers } from '@/lib';
import { Button } from '@/ui';

export interface ContentEntryProps {
  offerId: string;
  /** Who is looking: sets `?as=` on the content plan page. */
  viewer: 'brand' | 'manager';
  className?: string;
}

/** Where the content plan of an offer lives. */
export function contentPlanPath(offerId: string, viewer: 'brand' | 'manager'): string {
  return `/deal/${encodeURIComponent(offerId)}/content?as=${viewer}`;
}

/**
 * The link "Content plan" on an accepted offer (docs/15-content-addon.md section 5).
 * Renders nothing unless the offer is accepted. Reads the shared offers poll, so any number of
 * entries on one screen cost one request.
 */
export function ContentEntry({ offerId, viewer, className }: ContentEntryProps) {
  const offers = useOffers();
  const offer = offers.data?.offers.find((item) => item.id === offerId);
  if (offer?.status !== 'accepted') return null;
  return (
    <Button asChild variant="ghost" size="sm" iconLeft={<Clapperboard aria-hidden="true" />} className={className}>
      <Link to={contentPlanPath(offerId, viewer)}>Content plan</Link>
    </Button>
  );
}
