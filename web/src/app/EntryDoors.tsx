import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { inboxPath } from '@/features/inbox/view';
import './entry.css';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  headline: "A brand's brief becomes a booked deal.",
  lead: 'Write what you are promoting. See which Romanian artists and creators fit and why, send offers, and get an answer from their manager.',
} as const;

const ROLES = [
  { key: 'brand', to: '/brand', title: 'I am a brand', body: 'Write a brief, then send offers to the artists and creators who fit.', action: 'Write a brief' },
  { key: 'manager', to: '/inbox', title: 'I manage creators', body: 'Every offer for your roster arrives in one inbox, set against each rate card.', action: 'Open the inbox' },
  // A creator with no manager: the inbox view that holds their offers.
  { key: 'creator', to: inboxPath('independent'), title: 'I am a creator', body: 'Set your rate card once, then accept or decline the offers that reach you.', action: 'See my offers' },
] as const;

/**
 * `/`, under the film: what the product does in one sentence, then the three ways in as role cards
 * (docs/19-frontend-reference.md, section 5). Nothing else: no counts, no demo note. A card is one
 * link. It has no fill and no border at rest; under the pointer or keyboard focus the accent wipes
 * in along its top edge, it gets its fill and shadow, and the arrow moves.
 */
export function EntryDoors() {
  return (
    <section className="entry">
      <h1 className="entry-title">{copy.headline}</h1>
      <p className="entry-lead">{copy.lead}</p>

      <div className="entry-roles">
        {ROLES.map((role) => (
          <Link key={role.key} to={role.to} className="role-card hover-edge press press-soft group">
            <h2 className="role-title">{role.title}</h2>
            <p className="role-body">{role.body}</p>
            <span className="role-go">
              {role.action}
              <ArrowRight aria-hidden="true" size={16} strokeWidth={2.2} className="nudge" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
