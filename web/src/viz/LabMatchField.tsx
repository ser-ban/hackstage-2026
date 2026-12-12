import { useMemo, useState } from 'react';
import type { Coverage, CreatorCard, FieldTuple } from '@shared/contracts';
import { Avatar, Chip, FlyIn, PageShell } from '@/ui';
import { MatchField, type MatchFieldOrigin, type MatchFieldStatus } from './MatchField';

// Fixture: produced by code, invented handles only. No real handle appears here.
const SYLLABLES = ['ka', 'vo', 'mi', 'ru', 'ze', 'ta', 'lo', 'ni', 'be', 'su', 'dra', 'fen'];

function fixture(count: number): { field: FieldTuple[]; candidates: CreatorCard[] } {
  let seed = 20261212;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const pick = () => SYLLABLES[Math.floor(rand() * SYLLABLES.length) % SYLLABLES.length];
  const field: FieldTuple[] = [];
  const candidates: CreatorCard[] = [];
  for (let i = 0; i < count; i += 1) {
    const handle = `${pick()}${pick()}.${pick()}${i}`;
    const id = `tiktok:${handle}`;
    const followers = Math.round(5_000 + rand() * 600_000);
    field.push([id, Math.floor(rand() * 25) % 25, 1, followers, 0]);
    if (candidates.length < 40) {
      candidates.push({
        id,
        lane: 'roster',
        platform: 'tiktok',
        handle,
        name: `${pick()}${pick()} ${pick()}${pick()}`,
        kind: 'creator',
        followers,
        tier: followers < 25_000 ? 'nano' : followers < 100_000 ? 'micro' : followers < 500_000 ? 'mid' : 'macro',
        niches: ['lifestyle'],
        city: null,
        engagementPct: 3.5,
        manager: null,
      });
    }
  }
  return { field, candidates };
}

const STATUSES: MatchFieldStatus[] = ['idle', 'parsing', 'ranking', 'resolved', 'error'];

/** `/lab/matchfield`: the harness. Minimal at level 0; the VIZ session grows it. */
export function LabMatchField() {
  const { field, candidates } = useMemo(() => fixture(60), []);
  const winnerIds = useMemo(() => candidates.slice(0, 8).map((c) => c.id), [candidates]);
  const coverage: Coverage = useMemo(
    () => ({ level: 'good', strictMatches: 14, considered: candidates.length, rosterSize: field.length, indexSize: 0, relaxed: [], message: '' }),
    [candidates.length, field.length],
  );
  const [status, setStatus] = useState<MatchFieldStatus>('idle');
  const [focus, setFocus] = useState<string | null>(null);
  const [origins, setOrigins] = useState<MatchFieldOrigin[] | null>(null);
  const [resolvedCalls, setResolvedCalls] = useState(0);
  const after = status === 'ranking' || status === 'resolved';

  return (
    <PageShell area="neutral">
      <h1 className="m-0 text-h1">MatchField lab</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Chip
            key={s}
            size="lg"
            selected={status === s}
            onClick={() => {
              if (s !== 'resolved') setOrigins(null);
              setStatus(s);
            }}
          >
            {s}
          </Chip>
        ))}
      </div>
      <div className="mt-4 border border-rule-1" style={{ width: 'min(960px, 100%)', height: 540 }}>
        <MatchField
          status={status}
          field={field}
          coverage={after ? coverage : null}
          candidates={after ? candidates : null}
          winnerIds={status === 'resolved' ? winnerIds : null}
          onFocus={setFocus}
          onResolved={(o) => {
            setOrigins(o);
            setResolvedCalls((n) => n + 1);
          }}
        />
      </div>
      <p className="m-0 mt-4 text-body text-fg-2">
        onFocus: {focus ?? 'null'} | onResolved calls: {resolvedCalls} | origins in the last call: {origins ? origins.length : 0}
      </p>
      {origins ? (
        <div className="mt-6 flex flex-wrap gap-6">
          {winnerIds.map((id, i) => {
            const creator = candidates.find((c) => c.id === id);
            if (!creator) return null;
            return (
              <FlyIn key={id} origin={origins.find((o) => o.id === id)} delayMs={i * 40}>
                <Avatar id={creator.id} name={creator.name} size="lg" ring="match" />
              </FlyIn>
            );
          })}
        </div>
      ) : null}
    </PageShell>
  );
}
