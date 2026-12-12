import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { MANAGER_COMMISSION_BPS, WITHHOLDING_BPS } from '@shared/constants';
import type { CreatorCard, LikenessRosterItem, Meta, Offer } from '@shared/contracts';
import { compactFollowers, deliverableLabel } from '@shared/format';
import { useContentPlan, useLikenessRoster, useMeta, useOffers } from '@/lib';
import { AiMark, AuthorityRing, Avatar, Button, Chip, ErrorState, Money, Overline, PageShell, PlatformIcon, Quote, Segmented, SignTick, Skeleton, Stagger, StatusPill, Surface, toast } from '@/ui';
import { ClipDialog, ClipTiles } from '@/features/content/ClipWall';
import { copy as planCopy, formatLabel, likenessCopy } from '@/features/content/copy';
import { clipsBy, type GalleryClip } from '@/features/content/gallery';
import { useGallery } from '@/lib/gallery-hooks';
import { LikenessPanel } from '@/features/content/LikenessSheet';
import { breakdownModel, type BreakdownModel } from '@/features/inbox/breakdown';
import { useOwnLikeness, useOwnLikenessPatch } from './consent';
import { copy } from './copy';
import { chosenCreator, creatorChoices, engagementText, inboxOfferPath, offersOf, WHO_PARAM, type CreatorChoice } from './creator';
import './creator.css';

const TIER_LABEL = { nano: 'Nano', micro: 'Micro', mid: 'Mid', macro: 'Macro' } as const;
const LEVEL_ITEMS = (['none', 'preview', 'licensed'] as const).map((value) => ({ value, label: likenessCopy.level[value] }));

type Managers = Meta['managers'];
const managerName = (managers: Managers | undefined, id: Offer['managerId']) => (id ? (managers?.find((manager) => manager.id === id)?.name ?? null) : null);

/** The head of a section: its name as a title, and what belongs at its right end. */
function SectionHead({ id, title, aside }: { id: string; title: string; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h2 id={id} className="m-0 text-h2 text-fg-1">
        {title}
      </h2>
      <span aria-hidden="true" className="rule-fade-right hidden min-w-6 flex-1 sm:block" />
      {aside}
    </div>
  );
}

/**
 * "Who are you?": whose page this is. A button that names the creator; it opens a short list of
 * everyone who has an offer. Escape, a click outside or focus leaving closes it.
 */
function WhoPicker({ choices, current, managers, onChange }: { choices: CreatorChoice[]; current: CreatorChoice; managers: Managers | undefined; onChange: (creatorId: string) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="who"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <span id={`${id}-label`} className="who-label">
        {copy.whoAreYou}
      </span>
      <button ref={button} type="button" className="who-button" aria-expanded={open} aria-controls={`${id}-list`} aria-labelledby={`${id}-label ${id}-value`} onClick={() => setOpen((was) => !was)}>
        <span aria-hidden="true" className="inline-flex">
          <Avatar id={current.creator.id} name={current.creator.name} size={28} />
        </span>
        <span id={`${id}-value`}>{current.creator.name}</span>
        <ChevronDown aria-hidden="true" size={16} className="who-chevron" />
      </button>
      {open ? (
        <div id={`${id}-list`} role="group" aria-labelledby={`${id}-label`} className="who-list rise">
          {choices.map((choice) => (
            <button
              key={choice.creator.id}
              type="button"
              aria-pressed={choice.creator.id === current.creator.id}
              className="who-option"
              onClick={() => {
                setOpen(false);
                button.current?.focus();
                onChange(choice.creator.id);
              }}
            >
              <span aria-hidden="true" className="inline-flex">
                <Avatar id={choice.creator.id} name={choice.creator.name} size={28} />
              </span>
              <span className="who-option-text">
                <span>{choice.creator.name}</span>
                <span className="who-option-note">{managerName(managers, choice.managerId) ?? copy.independent}</span>
              </span>
              <Check aria-hidden="true" size={16} className="who-check" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A section with nothing in it: one quiet line. */
function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="creator-empty">{children}</p>;
}

/**
 * What the creator receives from one offer, read top to bottom like a receipt: the amount on the
 * table, the one deduction, then what is left. The arithmetic is the inbox's (`breakdownModel`);
 * the words are the creator's. The only gold amount is the last one.
 */
function Receipt({ model, manager, status }: { model: BreakdownModel; manager: string | null; status: Offer['status'] }) {
  const { muted } = model;
  // Only an accepted offer is money the creator receives; before that it is what they would, and after a decline what they would have.
  const netLabel = status === 'accepted' ? copy.youReceive : status === 'declined' ? copy.youWouldHaveReceived : copy.youWouldReceive;
  const deduction = model.deduction.kind === 'commission' ? copy.commission(manager ?? '', MANAGER_COMMISSION_BPS / 100).trim() : copy.tax(WITHHOLDING_BPS / 100);
  return (
    <section aria-labelledby="creator-money" className="flex flex-col gap-2.5" data-receipt="">
      <h3 id="creator-money" className="m-0 text-micro text-fg-3">
        {copy.money}
      </h3>
      <Surface level={1} padding="none">
        <dl className="m-0">
          <div className="flex flex-col gap-2 px-4 pb-3.5 pt-3.5 [@media(max-height:640px)]:gap-1.5 [@media(max-height:640px)]:pb-2.5 [@media(max-height:640px)]:pt-2.5">
            {model.amounts.map((line) => (
              <div key={line.kind} className="flex items-baseline justify-between gap-3">
                <dt className={muted || line.strike ? 'text-label text-fg-3' : 'text-label text-fg-1'}>{copy.amount[line.kind]}</dt>
                <dd className="m-0 text-right">
                  <Money cents={line.cents} size="md" tone={muted ? 'muted' : 'plain'} strike={line.strike} />
                </dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-label text-fg-3">{deduction}</dt>
              <dd className="m-0 text-right">
                <Money cents={model.deduction.cents} size="sm" tone="muted" negative />
              </dd>
            </div>
          </div>
          <div className={muted ? 'flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-t border-rule-1 px-4 pb-3.5 pt-3' : 'flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-t border-money-rule px-4 pb-3.5 pt-3'}>
            <dt className={muted ? 'pb-[3px] text-label text-fg-3' : 'pb-[3px] text-label text-fg-1'}>{netLabel}</dt>
            <dd className="m-0 ml-auto text-right">
              <Money cents={model.netCents} size="xl" tone={muted ? 'muted' : 'gold'} />
            </dd>
          </div>
        </dl>
      </Surface>
    </section>
  );
}

/**
 * "Your offers": every offer for this creator with its status and what they receive from it. A
 * row shows the money of its offer under the list (the inbox's own arithmetic, read only); the
 * link at its end opens the offer in the inbox, where it is answered.
 */
function Offers({ offers, manager }: { offers: Offer[]; manager: string | null }) {
  // The offer whose money is shown: the one chosen, or the first one that is still alive.
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = offers.find((offer) => offer.id === chosen) ?? offers.find((offer) => offer.status !== 'declined') ?? offers[0];
  if (offers.length === 0) return <EmptyLine>{copy.offersEmpty}</EmptyLine>;
  return (
    <div className="flex flex-col gap-4">
      <Surface level={1} padding="none" as="ul" className="m-0 list-none divide-y divide-rule-1 overflow-hidden">
        {offers.map((offer) => {
          const net = breakdownModel(offer).netCents;
          const selected = offer.id === shown?.id;
          return (
            <li key={offer.id} className="creator-offer-row flex items-stretch" data-offer={offer.id} data-selected={selected || undefined}>
              <button type="button" className="creator-offer" aria-pressed={selected} onClick={() => setChosen(offer.id)}>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="sr-only">{copy.showMoney(offer.brand.name)}. </span>
                  <span className="truncate text-h3 text-fg-1">{offer.brand.name}</span>
                  <span className="truncate text-label text-fg-3">{deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}</span>
                </span>
                <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" size="sm" />
                <span className="flex w-[104px] shrink-0 flex-col items-end">
                  <span className="text-[11px] font-[600] uppercase leading-[14px] tracking-[0.08em] text-fg-3">{copy.youReceive}</span>
                  <Money cents={net} size="md" tone={offer.status === 'declined' ? 'muted' : 'plain'} />
                </span>
              </button>
              <Link
                to={inboxOfferPath(offer)}
                aria-label={`${copy.openInInbox}: ${offer.brand.name}`}
                title={copy.openInInbox}
                className="press group inline-flex w-12 shrink-0 items-center justify-center border-l border-rule-1 text-fg-3 no-underline hover:bg-surface-2 hover:text-fg-1"
              >
                <ArrowRight aria-hidden="true" size={16} className="nudge" />
              </Link>
            </li>
          );
        })}
      </Surface>
      {shown ? (
        <div className="flex flex-col gap-3" data-money-of={shown.id}>
          <Receipt model={breakdownModel(shown)} manager={manager} status={shown.status} />
          <Button asChild variant="ghost" size="sm" iconRight={<ArrowRight aria-hidden="true" />} className="self-start">
            <Link to={inboxOfferPath(shown)}>{copy.openInInbox}</Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** "Your numbers": what the profile's card carries, and the Authority ring with its one line. */
function Numbers({ creator }: { creator: CreatorCard }) {
  return (
    <Surface level={1} padding="none" className="grid grid-cols-2 divide-x divide-rule-1">
      <dl className="m-0 flex flex-col divide-y divide-rule-1">
        <div className="flex flex-col gap-1 px-4 py-3.5">
          <Overline as="dt">{copy.followers}</Overline>
          <dd className="figure m-0 text-figure-lg text-fg-1">{compactFollowers(creator.followers)}</dd>
        </div>
        <div className="flex flex-col gap-1 px-4 py-3.5">
          <Overline as="dt">{copy.engagement}</Overline>
          <dd className="figure m-0 text-figure-lg text-fg-1">{engagementText(creator.engagementPct)}</dd>
        </div>
      </dl>
      <div className="flex flex-col items-start justify-center gap-2.5 px-4 py-3.5">
        <AuthorityRing value={creator.authority} size="lg" caption="side" />
        <p className="m-0 text-label text-fg-2">{copy.authorityLine}</p>
      </div>
    </Surface>
  );
}

/**
 * "Your likeness and consent" for a creator with a manager: the record as the manager keeps it,
 * read only, with the line that says who sets it.
 */
function ManagedConsent({ creatorId, managerId, manager }: { creatorId: string; managerId: NonNullable<Offer['managerId']>; manager: string }) {
  const roster = useLikenessRoster(managerId);
  const item = roster.data?.creators.find((entry) => entry.creatorId === creatorId);
  if (roster.data === undefined) {
    return roster.isError ? <ErrorState compact title={copy.consentError} onRetry={() => void roster.refetch()} /> : <Skeleton shape="block" height={180} />;
  }
  if (!item) return <EmptyLine>{copy.consentUnread}</EmptyLine>;
  return (
    <Surface level={1} padding="md" className="flex flex-col gap-4" data-consent-by="manager">
      <LikenessPanel item={item} readOnly bare />
      <p className="m-0 text-label text-fg-3">{copy.setBy(manager)}</p>
    </Surface>
  );
}

/**
 * The same for a creator with no manager: they set their own record. The server can change it but
 * cannot yet be asked for it (see consent.ts), so until a change has been saved the page shows
 * the level the creator's content plan carries, and the level is the one thing to set.
 */
function OwnConsent({ creatorId, planOffer }: { creatorId: string; planOffer: Offer | undefined }) {
  const record = useOwnLikeness(creatorId, true);
  const patch = useOwnLikenessPatch(creatorId);
  const plan = useContentPlan(planOffer?.id ?? '', { enabled: planOffer !== undefined, viewer: 'manager' });
  const failed = () => toast({ title: likenessCopy.saveError, tone: 'error' });
  const item: LikenessRosterItem | null = record.data ?? null;

  if (record.isPending) return <Skeleton shape="block" height={180} />;
  if (item) {
    return (
      <Surface level={1} padding="md" className="flex flex-col gap-4" data-consent-by="creator">
        <LikenessPanel item={item} bare save={(edit) => patch.mutate(typeof edit === 'function' ? edit(item) : edit, { onError: failed })} />
        <p className="m-0 text-label text-fg-3">{copy.setByYou}</p>
      </Surface>
    );
  }
  const level = plan.data?.likenessConsent;
  if (level === undefined) {
    return planOffer !== undefined && plan.isPending ? <Skeleton shape="block" height={120} /> : <EmptyLine>{copy.consentUnread}</EmptyLine>;
  }
  return (
    <Surface level={1} padding="md" className="flex flex-col gap-3" data-consent-by="creator" data-consent-known="level">
      <Overline as="h3">{likenessCopy.levelLabel}</Overline>
      <Segmented label={likenessCopy.levelLabel} size="md" value={level} onChange={(consent) => (consent === level ? undefined : patch.mutate({ consent }, { onError: failed }))} items={LEVEL_ITEMS} className="self-start" />
      <p className="m-0 flex min-h-[56px] items-center rounded-md bg-tint-1 px-3 py-2 text-label text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-1)]" aria-live="polite">
        {likenessCopy.allows[level]}
      </p>
      <p className="m-0 text-label text-fg-3">{copy.setByYou}</p>
    </Surface>
  );
}

/** The concepts already written for one accepted deal: the hook, what you say and the caption of each. */
function OfferIdeas({ offer }: { offer: Offer }) {
  const plan = useContentPlan(offer.id, { viewer: 'manager' });
  const data = plan.data;
  const approver = offer.creator.manager?.name ?? offer.creator.name;
  return (
    <div className="flex flex-col gap-3" data-ideas-for={offer.id}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="m-0 flex items-center gap-2 text-h3 text-fg-1">
          {copy.ideasFor(offer.brand.name)}
          <span className="text-label text-fg-3">{deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}</span>
        </h3>
        <Button asChild variant="quiet" size="sm" iconRight={<ArrowRight aria-hidden="true" />}>
          <Link to={`/deal/${encodeURIComponent(offer.id)}/content?as=manager`}>{copy.openPlan}</Link>
        </Button>
      </div>
      {data === undefined ? (
        plan.isError ? (
          <ErrorState compact title={copy.ideasError} onRetry={() => void plan.refetch()} />
        ) : (
          <div className="grid gap-3 md:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} shape="block" height={220} />
            ))}
          </div>
        )
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
          {data.concepts.map((concept) => {
            const mark = data.source === 'ai' ? 'ai' : 'template';
            const approved = data.approvedConceptId === concept.id;
            return (
              <Surface as="li" key={concept.id} level={1} padding="none" className="flex flex-col gap-3 p-4" data-idea={concept.id} data-approved={approved || undefined}>
                <div className="flex flex-col items-start gap-2">
                  <Chip>{formatLabel[concept.format]}</Chip>
                  <h4 className="m-0 text-h2 text-fg-1">{concept.title}</h4>
                  {approved ? (
                    <p className="m-0 flex items-center gap-1.5 text-label text-fg-1">
                      <SignTick size={14} className="text-state-ok" />
                      {planCopy.approvedBy(approver)}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Overline as="span">{planCopy.hook}</Overline>
                  <p className="m-0 text-body text-fg-1">
                    <AiMark source={mark}>{concept.hook}</AiMark>
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Overline as="span">{planCopy.voiceover}</Overline>
                  <Quote clamp={false} className="[&>blockquote]:text-body">
                    <AiMark source={mark}>
                      {concept.voiceover.map((line, i) => (
                        <Fragment key={i}>
                          {i > 0 ? <br /> : null}
                          {line}
                        </Fragment>
                      ))}
                    </AiMark>
                  </Quote>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Overline as="span">{planCopy.caption}</Overline>
                  <p className="m-0 text-label text-fg-2">
                    <AiMark source={mark}>{concept.caption}</AiMark>
                  </p>
                </div>
              </Surface>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** `/creator`: one creator's own view, built from what the product already holds about them. */
export function CreatorPage() {
  const [search, setSearch] = useSearchParams();
  const offersQuery = useOffers();
  const meta = useMeta();
  const all = offersQuery.data?.offers;
  const choices = useMemo(() => creatorChoices(all ?? []), [all]);
  const current = useMemo(() => chosenCreator(choices, all ?? [], search.get(WHO_PARAM)), [choices, all, search]);
  const gallery = useGallery('manager');
  const [openClip, setOpenClip] = useState<GalleryClip | null>(null);

  const choose = (creatorId: string) => {
    const next = new URLSearchParams(search);
    next.set(WHO_PARAM, creatorId);
    setSearch(next, { replace: true });
  };

  if (all === undefined || current === null) {
    return (
      <PageShell area="neutral">
        {all === undefined ? (
          offersQuery.isError ? (
            <ErrorState title={copy.loadError} onRetry={() => void offersQuery.refetch()} />
          ) : (
            <div className="flex flex-col gap-5" aria-busy="true">
              <Skeleton width={280} height={40} />
              <Skeleton shape="block" height={220} />
            </div>
          )
        ) : (
          <EmptyLine>{copy.noCreators}</EmptyLine>
        )}
      </PageShell>
    );
  }

  const { creator, managerId } = current;
  const manager = managerName(meta.data?.managers, managerId);
  const mine = offersOf(all, creator.id);
  const accepted = mine.filter((offer) => offer.status === 'accepted');
  const clips = gallery.data ? clipsBy<GalleryClip>(gallery.data.items, creator.id) : undefined;

  return (
    <PageShell area="neutral" identity={{ id: creator.id, name: creator.name, detail: manager ? copy.managedBy(manager) : copy.independent }} className="[@media(max-height:640px)]:pt-4">
      <Stagger className="flex flex-col gap-8 [@media(max-height:640px)]:gap-5" key={creator.id}>
        <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar id={creator.id} name={creator.name} size="lg" />
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="m-0 text-h1 text-fg-1">{creator.name}</h1>
              <p className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-label text-fg-3">
                <span>@{creator.handle}</span>
                <PlatformIcon platform={creator.platform} size={16} withLabel />
                <Chip>{TIER_LABEL[creator.tier]}</Chip>
                <span className="text-fg-2">{manager ? copy.managedBy(manager) : copy.independent}</span>
              </p>
            </div>
          </div>
          <WhoPicker choices={choices} current={current} managers={meta.data?.managers} onChange={choose} />
        </header>

        {/* The deals on the left, with the money of the one chosen; who the creator is and what they allow on the right. */}
        {/* One column that cannot grow past the window under 980 px: a panel with a long line used to widen it. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <section aria-labelledby="creator-offers" className="flex flex-col gap-3" data-section="offers">
            <SectionHead id="creator-offers" title={copy.offers} />
            <Offers key={creator.id} offers={mine} manager={manager} />
          </section>
          <div className="flex min-w-0 flex-col gap-8 [@media(max-height:640px)]:gap-5">
            <section aria-labelledby="creator-numbers" className="flex flex-col gap-3" data-section="numbers">
              <SectionHead id="creator-numbers" title={copy.numbers} />
              <Numbers creator={creator} />
            </section>
            <section aria-labelledby="creator-consent" className="flex flex-col gap-3" data-section="consent">
              <SectionHead id="creator-consent" title={copy.consent} />
              {managerId && manager ? <ManagedConsent creatorId={creator.id} managerId={managerId} manager={manager} /> : <OwnConsent key={creator.id} creatorId={creator.id} planOffer={accepted[0]} />}
            </section>
          </div>
        </div>

        <section aria-labelledby="creator-ideas" className="flex flex-col gap-4" data-section="ideas">
          <SectionHead id="creator-ideas" title={copy.ideas} />
          {accepted.length === 0 ? <EmptyLine>{copy.ideasEmpty}</EmptyLine> : accepted.map((offer) => <OfferIdeas key={offer.id} offer={offer} />)}
          <div className="flex flex-col gap-3" data-section="clips">
            <h3 className="m-0 text-h3 text-fg-1">{copy.clips}</h3>
            {clips === undefined ? (
              gallery.isError ? (
                <ErrorState compact title={copy.ideasError} onRetry={() => void gallery.refetch()} />
              ) : (
                <Skeleton shape="block" height={120} />
              )
            ) : clips.length === 0 ? (
              <EmptyLine>{copy.clipsEmpty}</EmptyLine>
            ) : (
              <ClipTiles clips={clips} onOpen={setOpenClip} turns={openClip === null} dense />
            )}
          </div>
        </section>
      </Stagger>
      <ClipDialog clip={openClip} viewer="manager" onClose={() => setOpenClip(null)} />
    </PageShell>
  );
}

