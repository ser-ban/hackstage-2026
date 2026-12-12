import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { inboxPath } from '@/features/inbox/view';
import { useField } from '@/lib';
import { Button } from '@/ui';
import { MatchField } from '@/viz';
import { briefPrefillPath } from './brief-prefill';
import './entry.css';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  headline: "A brand's brief becomes a booked deal.",
  lead: 'Write what you are promoting. See which Romanian artists and creators fit and why, send offers, and get an answer from their manager.',
  // The search: the same words as the composer it hands the brief to.
  briefLabel: 'Your brief',
  briefPlaceholder: 'What are you promoting?',
  find: 'Find who fits',
} as const;

const ROLES = [
  { key: 'brand', to: '/brand', title: 'I am a brand', body: 'Write a brief, then send offers to the artists and creators who fit.', action: 'Write a brief' },
  { key: 'manager', to: '/inbox', title: 'I manage creators', body: 'Every offer for your roster arrives in one inbox, set against each rate card.', action: 'Open the inbox' },
  // A creator with no manager: the inbox view that holds their offers.
  { key: 'creator', to: inboxPath('independent'), title: 'I am a creator', body: 'Set your rate card once, then accept or decline the offers that reach you.', action: 'See my offers' },
] as const;

// The match visual with no frame and no captions: the page is its background.
const fieldVars = { '--mf-bg': 'transparent', '--mf-caption-min': '0px' } as CSSProperties;

/**
 * `/`, under the film (docs/19-frontend-reference.md, section 5). On the left what the product
 * does, in a headline and one sentence, and the search: a brief typed here is handed to the
 * composer (`/brand`), where the search runs. On the right the match visual at rest: every dot is
 * one profile in the data, around the ring they are gathered into when a brief is searched. Then
 * the three ways in, as role cards. A card is one link; it has no fill and no border at rest.
 */
export function EntryDoors() {
  const field = useField();
  const navigate = useNavigate();
  const [brief, setBrief] = useState('');
  const onSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = brief.trim();
    navigate(text === '' ? '/brand' : briefPrefillPath(text));
  };

  return (
    <section className="entry">
      <div className="entry-head">
        <div className="min-w-0">
          <h1 className="entry-title">{copy.headline}</h1>
          <p className="entry-lead">{copy.lead}</p>
          <form role="search" className="entry-search" onSubmit={onSearch}>
            <input
              type="text"
              className="field entry-search-field"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              aria-label={copy.briefLabel}
              placeholder={copy.briefPlaceholder}
              maxLength={2000}
              autoComplete="off"
            />
            <Button type="submit" size="lg">
              {copy.find}
            </Button>
          </form>
        </div>
        {/* Decoration for assistive technology: the sentence beside it says what it shows. */}
        <div aria-hidden="true" className="entry-field" style={fieldVars}>
          {field.data ? <MatchField status="idle" field={field.data} candidates={null} winnerIds={null} /> : null}
        </div>
      </div>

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
