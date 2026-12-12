import { compactFollowers, formatCount } from '@shared/format';
import { AuthorityRing, Avatar, Meter, Skeleton } from '@/ui';
import { copy } from './copy';
import { useAuthorityPair } from './data';
import { followerShare, type ChartProfile } from './logic';
import { Reveal } from './Reveal';
import type { RevealState } from './use-reveal';

const c = copy.authority;

// A bar is never thinner than this part of its track, so the smaller count still shows as a mark.
const MIN_SHARE = 0.008;

function Row({ profile, share, state }: { profile: ChartProfile; share: number; state: RevealState }) {
  const named = profile.name.length > 0;
  return (
    <div className="ld-auth-row" role="group" aria-label={named ? profile.name : c.profile}>
      <div className="ld-auth-who">
        {named ? <Avatar id={profile.id} name={profile.name} size="lg" /> : null}
        <div className="min-w-0">
          {named ? <p className="ld-auth-name">{profile.name}</p> : null}
          <p className="ld-auth-tag">{profile.handle ? `@${profile.handle}` : c.profile}</p>
        </div>
      </div>
      <div className="ld-auth-followers">
        <p className="ld-auth-figure figure" title={formatCount(profile.followers)}>
          {compactFollowers(profile.followers)}
        </p>
        {/* Keyed by the state: the bar fills from zero once more as the chart comes into view. */}
        <Meter key={state} value={Math.max(share, MIN_SHARE)} label={c.followers} valueText={formatCount(profile.followers)} className="ld-auth-bar" />
      </div>
      {/* The product's own ring, drawn at the size of this chart. */}
      <div className="ld-auth-ring">
        <AuthorityRing key={state} value={profile.authority} size="lg" />
      </div>
    </div>
  );
}

function Loading() {
  return (
    <>
      {[0, 1].map((i) => (
        <div key={i} className="ld-auth-row" aria-hidden="true">
          <div className="ld-auth-who">
            <Skeleton shape="circle" width={56} height={56} />
            <Skeleton width={120} height={16} />
          </div>
          <Skeleton shape="block" height={56} />
          <Skeleton shape="circle" width={84} height={84} />
        </div>
      ))}
    </>
  );
}

/**
 * Authority, the key value piece (docs/18-dna.md section 3), and the largest thing on the page.
 * Two example profiles from the data: one with many followers and a lower Authority, one with few
 * followers and a higher one (chosen by `pickContrastPair`). Followers are bars on one scale;
 * Authority is the product's ring with the number, exactly as the data gives it. Nothing here
 * works a score out.
 */
export function AuthoritySection() {
  const pair = useAuthorityPair();
  const share = pair.data ? followerShare(pair.data) : null;
  return (
    <section className="ld-section ld-auth" aria-labelledby="ld-auth-title">
      <Reveal className="ld-auth-head">
        <h2 id="ld-auth-title" className="ld-auth-title">
          {c.title}
        </h2>
        <p className="ld-auth-claim">{c.claim}</p>
      </Reveal>
      <Reveal className="ld-auth-chart lift-2" role="group" aria-label={c.chartLabel}>
        {(state) => (
          <>
            <div className="ld-auth-keys" aria-hidden="true">
              <span>{c.profiles}</span>
              <span>{c.followers}</span>
              <span>{c.title}</span>
            </div>
            {pair.data && share ? (
              <>
                <Row profile={pair.data.large} share={share.large} state={state} />
                <Row profile={pair.data.small} share={share.small} state={state} />
              </>
            ) : (
              <Loading />
            )}
          </>
        )}
      </Reveal>
      <Reveal as="p" mode="self" className="ld-auth-question">
        {c.question}
      </Reveal>
    </section>
  );
}
