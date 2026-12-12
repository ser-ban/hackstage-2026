import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STUDIO_LIMITS, STUDIO_PRESET, type BriefTemplate, type MediaPolicy } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { briefPrefillPath } from '@/app/brief-prefill';
import { useMeta, useStudioPlan, useStudioPlanById, useStudioPreview, useStudioPreviewAvailable, useStudioRosterFits } from '@/lib';
import { Avatar, Banner, Button, Chip, EmptyState, ErrorState, PageShell, PlatformIcon, Skeleton, Surface, TextArea, toast } from '@/ui';
import { ConceptCard } from './ConceptCard';
import { previewCopy, studioCopy as copy } from './copy';
import { PreviewPanel } from './PreviewPanel';

type Lang = 'ro' | 'en';

const oneLine = (text: string) => text.replace(/\s*\n+\s*/g, ' ');

/** The song-release brief template with the artist and the song filled in; the rest stays in brackets. */
export function songBrief(templates: BriefTemplate[] | undefined, lang: Lang, artist: string, song: string): string | null {
  const template = templates?.find((item) => item.id === `t_song_${lang}`);
  if (!template || song.trim() === '') return null;
  return template.text.replace('[artist]', artist).replace(lang === 'ro' ? '[piesă]' : '[song]', song.trim());
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-body text-fg-3">{label}</span>
      <span className="text-h3 text-fg-1">{value}</span>
    </div>
  );
}

const TIER_LABEL = { nano: 'Nano', micro: 'Micro', mid: 'Mid', macro: 'Macro' } as const;

/**
 * The label's own creators that fit the song's mood: a card and a reason each, no money. The tier
 * is on every row, because a label signs creators of every size.
 */
function RosterFits({ mood, manager }: { mood: string; manager: string | undefined }) {
  const fits = useStudioRosterFits(mood);
  const list = fits.data?.fits;
  return (
    <section className="mt-8 flex flex-col gap-3" data-roster-fits="">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-h2 text-fg-1">{copy.rosterTitle}</h2>
        {manager ? <p className="m-0 text-body text-fg-3">{copy.rosterNote(manager)}</p> : null}
      </div>
      {list === undefined ? (
        fits.isError ? (
          <ErrorState title={copy.rosterError} onRetry={() => void fits.refetch()} />
        ) : (
          <div className="flex flex-col gap-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} shape="block" height={64} />
            ))}
          </div>
        )
      ) : list.length === 0 ? (
        <EmptyState title={copy.rosterEmpty} />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {list.map(({ creator, reason }) => (
            <Surface as="li" key={creator.id} level={1} padding="sm" className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:flex-nowrap">
              <Avatar id={creator.id} name={creator.name} ring="example" />
              <div className="flex min-w-0 flex-col lg:w-56 lg:shrink-0">
                <span className="truncate text-h3 text-fg-1">{creator.name}</span>
                <span className="truncate text-body text-fg-3">@{creator.handle}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3 whitespace-nowrap text-body text-fg-2 lg:w-80">
                <PlatformIcon platform={creator.platform} withLabel />
                <span className="tabular-nums">{copy.followers(compactFollowers(creator.followers))}</span>
                <Chip size="lg">{TIER_LABEL[creator.tier]}</Chip>
              </div>
              <p className="m-0 min-w-0 basis-full text-body text-fg-2 lg:basis-auto lg:flex-1">{reason}</p>
            </Surface>
          ))}
        </ul>
      )}
    </section>
  );
}

/** `/studio`: the label's side. A song goes in, three concepts for creators come out. No deal, no price. */
export function StudioPage() {
  const [song, setSong] = useState<string>(STUDIO_PRESET.song);
  const [mood, setMood] = useState<string>(STUDIO_PRESET.mood);
  const [lang, setLang] = useState<Lang>('en');
  // The label's opt-in. The second option exists only while a preview is available.
  const [output, setOutput] = useState<MediaPolicy>('strategy_only');
  const [planId, setPlanId] = useState<string | null>(null);
  const meta = useMeta();
  const previewAvailable = useStudioPreviewAvailable().data?.available === true;
  const plan = useStudioPlan();
  // The plan as the server keeps it: it changes while a preview is being made.
  const kept = useStudioPlanById(planId).data;
  const result = kept ?? plan.data;
  const previewAction = useStudioPreview();

  const ready = song.trim() !== '' && mood.trim() !== '';
  const submit = () => {
    if (!ready || plan.isPending) return;
    plan.mutate(
      { song: song.trim(), mood: mood.trim(), lang, output: previewAvailable ? output : 'strategy_only' },
      { onSuccess: (made) => setPlanId(made.planId ?? null) },
    );
  };
  const startPreview = (conceptId: 'k1' | 'k2' | 'k3') => {
    if (!result?.planId) return;
    previewAction.mutate({ planId: result.planId, conceptId }, { onError: () => toast({ title: previewCopy.startError, tone: 'error' }) });
  };
  const brief = songBrief(meta.data?.briefTemplates, lang, STUDIO_PRESET.artist, song);

  return (
    <PageShell area="neutral">
      <header className="flex flex-col gap-3">
        <h1 className="m-0 text-h1 text-fg-1">{copy.title}</h1>
        <p className="m-0 text-body-lg text-fg-2">{copy.lead}</p>
        <Banner tone="warn">{copy.notice}</Banner>
      </header>

      <Surface level={1} className="mt-5 flex flex-col gap-5">
        <div className="grid gap-5 md:grid-cols-[auto_auto_1fr_1fr]">
          <Fact label={copy.artist} value={STUDIO_PRESET.artist} />
          <Fact label={copy.label} value={STUDIO_PRESET.label} />
          <TextArea label={copy.song} value={song} onChange={(value) => setSong(oneLine(value))} maxLength={STUDIO_LIMITS.song} rows={1} onSubmit={submit} />
          <TextArea label={copy.mood} value={mood} onChange={(value) => setMood(oneLine(value))} maxLength={STUDIO_LIMITS.mood} rows={1} onSubmit={submit} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-wrap gap-8">
            <div className="flex flex-col gap-2">
              <span className="text-body text-fg-3">{copy.language}</span>
              <div className="flex gap-2">
                <Chip size="lg" selected={lang === 'ro'} onClick={() => setLang('ro')}>
                  RO
                </Chip>
                <Chip size="lg" selected={lang === 'en'} onClick={() => setLang('en')}>
                  EN
                </Chip>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-body text-fg-3">{copy.output}</span>
              {/* The second option, with a generated preview, is rendered only when a preview is available. */}
              {previewAvailable ? (
                <div className="flex flex-wrap gap-2">
                  <Chip size="lg" selected={output === 'strategy_only'} onClick={() => setOutput('strategy_only')}>
                    {copy.strategyOnly}
                  </Chip>
                  <Chip size="lg" selected={output === 'preview_allowed'} onClick={() => setOutput('preview_allowed')}>
                    {copy.strategyAndPreview}
                  </Chip>
                </div>
              ) : (
                <Chip size="lg" tone="match">
                  {copy.strategyOnly}
                </Chip>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {brief && !result ? (
              <Button asChild variant="ghost" size="lg">
                <Link to={briefPrefillPath(brief)}>{copy.findCreators}</Link>
              </Button>
            ) : null}
            <Button size="lg" onClick={submit} loading={plan.isPending} disabled={!ready}>
              {copy.submit}
            </Button>
          </div>
        </div>
      </Surface>

      <section className="mt-6" aria-live="polite">
        {plan.isPending ? (
          <div aria-busy="true">
            <p className="m-0 text-body text-fg-2">{copy.loading}</p>
            <div className="mt-4 grid gap-5 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Surface key={i} level={1} className="flex flex-col gap-4">
                  <Skeleton width={120} height={28} />
                  <Skeleton width="70%" height={26} />
                  <Skeleton lines={2} />
                  <Skeleton lines={4} />
                </Surface>
              ))}
            </div>
          </div>
        ) : plan.isError ? (
          <ErrorState title={copy.error} onRetry={submit} />
        ) : result ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="m-0 text-h2 text-fg-1">{copy.resultTitle(result.song)}</h2>
              <p className="m-0 text-body text-fg-3">{copy.resultNote}</p>
            </div>
            {result.source === 'fallback' ? <Banner tone="info">{copy.fallbackBanner}</Banner> : null}
            <div className="grid items-start gap-5 lg:grid-cols-3">
              {result.concepts.map((concept) => {
                const chosen = result.previewConceptId === concept.id && result.preview && result.preview.status !== 'none';
                const canStart = result.previewAvailableFor?.includes(concept.id) === true;
                return (
                  <ConceptCard
                    key={concept.id}
                    concept={concept}
                    source={result.source}
                    state="open"
                    approvedBy=""
                    preview={
                      chosen && result.preview ? (
                        <PreviewPanel
                          preview={result.preview}
                          onScreenText={concept.onScreenText}
                          canStart={canStart}
                          onStart={() => startPreview(concept.id)}
                          starting={previewAction.isPending}
                        />
                      ) : canStart ? (
                        <PreviewPanel
                          preview={{ status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: true, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false }}
                          onScreenText={concept.onScreenText}
                          canStart
                          onStart={() => startPreview(concept.id)}
                          starting={previewAction.isPending && previewAction.variables?.conceptId === concept.id}
                        />
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {result ? <RosterFits mood={result.mood} manager={meta.data?.managers.find((manager) => manager.id === 'mgr_label')?.name} /> : null}

      {result && brief ? (
        <div className="mt-4">
          <Button asChild variant="ghost" size="lg">
            <Link to={briefPrefillPath(brief)}>{copy.findCreators}</Link>
          </Button>
        </div>
      ) : null}
    </PageShell>
  );
}
