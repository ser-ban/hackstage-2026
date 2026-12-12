import { useEffect, useId, useRef, useState } from 'react';
import { BadgeCheck, Check, ChevronRight, CircleSlash, Eye, Mic, ScanFace, type LucideIcon } from 'lucide-react';
import { LIKENESS_CONSENTS, LIKENESS_EXCLUSIONS, type LikenessConsent, type LikenessRosterItem } from '@shared/contracts';
import { cn, useLikenessSave, type LikenessEdit } from '@/lib';
import { Avatar, Button, Chip, Overline, PlatformIcon, Segmented, Sheet, toast } from '@/ui';
import { likenessCopy as copy } from './copy';
import { dateToSave, levelInForce, todayIso, withToggled } from './likeness';

const TIER_LABEL = { nano: 'Nano', micro: 'Micro', mid: 'Mid', macro: 'Macro' } as const;
const LEVEL_ICON: Record<LikenessConsent, LucideIcon> = { none: CircleSlash, preview: Eye, licensed: BadgeCheck };
const LEVEL_ITEMS = LIKENESS_CONSENTS.map((value) => ({ value, label: copy.level[value] }));

const changedOn = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * The quiet tag of a consent level: an icon and the level in words. Real text. The level shown is
 * the one that holds today.
 */
export function ConsentTag({ item, className }: { item: Pick<LikenessRosterItem, 'consent' | 'until'>; className?: string }) {
  const level = levelInForce(item);
  const Icon = LEVEL_ICON[level];
  // A level that changes while the tag is on screen pops in; the first one is simply there (as StatusPill does).
  const first = useRef(level);
  const changed = useRef(false);
  if (level !== first.current) changed.current = true;
  return (
    <span key={level} data-consent={level} className={cn('inline-flex items-center gap-1.5 text-label', changed.current && 'pop', level === 'none' ? 'text-fg-3' : 'text-fg-1', className)}>
      <Icon aria-hidden="true" size={13} strokeWidth={1.8} className={level === 'none' ? 'text-fg-4' : 'text-fg-2'} />
      {copy.level[level]}
    </span>
  );
}

/**
 * The foot of a roster card: the consent tag, and the button that opens the creator's record. The
 * button is the tag's own row; its hit area is the whole card (the card is `relative`), so a
 * pointer takes the card and the keyboard takes one button.
 */
export function ConsentFoot({ item, onOpen }: { item: LikenessRosterItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      data-likeness-open={item.creatorId}
      className="flex h-10 w-full shrink-0 cursor-pointer items-center justify-between gap-3 border-0 border-t border-solid border-rule-1 bg-transparent px-4 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
    >
      <span className="flex min-w-0 items-center">
        <span className="sr-only">{copy.open(item.name)} </span>
        <ConsentTag item={item} />
      </span>
      <ChevronRight aria-hidden="true" size={14} className="nudge shrink-0 text-fg-3" />
    </button>
  );
}

function OnFile({ icon: Icon, label, present, line }: { icon: LucideIcon; label: string; present: boolean; line: string }) {
  return (
    <div className="flex items-start gap-2.5 px-3 py-2.5" data-on-file={present}>
      <Icon aria-hidden="true" size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-fg-3" />
      <div className="flex min-w-0 flex-1 flex-col">
        <dt className="text-label text-fg-1">{label}</dt>
        <dd className={cn('m-0 text-label', present ? 'text-fg-2' : 'text-fg-3')}>{line}</dd>
      </div>
      {present ? <Check aria-hidden="true" size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-state-ok" /> : null}
    </div>
  );
}

/**
 * One creator's record, as the label keeps it: the level, what is on file, the categories ruled
 * out, the end date. Every change is saved at once; the list shows it before the server answers
 * and goes back if the server refuses.
 */
export interface LikenessPanelProps {
  item: LikenessRosterItem;
  /**
   * Saves a change of this record. Default: through the label's roster (`useLikenessSave`). The
   * creator's own page passes its own, for a creator with no manager.
   */
  save?: (edit: LikenessEdit) => void;
  /** The record as it stands, with nothing to change: a creator whose manager sets it. */
  readOnly?: boolean;
  /** Without the line that says who the record belongs to: the page around it already does. */
  bare?: boolean;
}

export function LikenessPanel({ item, save: saveOwn, readOnly = false, bare = false }: LikenessPanelProps) {
  const change = useLikenessSave();
  const untilId = useId();
  const notForId = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const save = saveOwn ?? ((edit: LikenessEdit) => change(item.creatorId, edit, { onError: () => toast({ title: copy.saveError, tone: 'error' }) }));

  // The date field holds what is typed; the record gets a day only once it is one (see dateToSave).
  const [draft, setDraft] = useState(item.until ?? '');
  useEffect(() => setDraft(item.until ?? ''), [item.until]);
  const onDate = (value: string) => {
    setDraft(value);
    const day = dateToSave(value);
    if (typeof day === 'string' && day !== item.until) save({ until: day });
  };
  // Leaving the field settles it: an emptied field clears the date, a half-typed one goes back to the record.
  const onDateBlur = () => {
    const day = dateToSave(draft);
    if (day === undefined) setDraft(item.until ?? '');
    else if (day === null && item.until !== null) save({ until: null });
  };
  const today = todayIso();
  const passed = item.until !== null && item.until < today;

  return (
    <div className={cn('flex flex-col', bare ? 'gap-5' : 'gap-6')} data-likeness={item.creatorId} data-read-only={readOnly || undefined}>
      {bare ? null : (
        <div className="flex items-center gap-3">
          <Avatar id={item.creatorId} name={item.name} ring="example" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-h3 text-fg-1">{item.name}</span>
            <span className="truncate text-label text-fg-3">@{item.handle}</span>
          </div>
          <span className="flex shrink-0 items-center gap-2.5 text-label text-fg-2">
            <PlatformIcon platform={item.platform} size={16} withLabel />
            <Chip>{TIER_LABEL[item.tier]}</Chip>
          </span>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <Overline as="h3">{copy.levelLabel}</Overline>
        {readOnly ? (
          // Nothing to choose: the level that holds today, in words.
          <ConsentTag item={item} className="text-body" />
        ) : (
          <Segmented label={copy.levelLabel} size="md" value={item.consent} onChange={(consent) => (consent === item.consent ? undefined : save({ consent }))} items={LEVEL_ITEMS} className="self-start" />
        )}
        {/* What the chosen level allows. The well keeps the height of two lines, so the sections under it stay put. */}
        <p className="m-0 flex min-h-[56px] items-center rounded-md bg-tint-1 px-3 py-2 text-label text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-1)]" aria-live="polite" data-allows={readOnly ? levelInForce(item) : item.consent}>
          {copy.allows[readOnly ? levelInForce(item) : item.consent]}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <Overline as="h3">{copy.onFile}</Overline>
        <dl className="lift-1 m-0 flex flex-col divide-y divide-rule-1 rounded-md">
          <OnFile icon={ScanFace} label={copy.face} present={item.faceOnFile} line={item.faceKind === 'fictional' ? copy.faceFictional : item.faceKind === 'consented' ? copy.faceConsented : copy.notOnFile} />
          <OnFile icon={Mic} label={copy.voice} present={item.voiceOnFile} line={item.voiceOnFile ? copy.voiceGiven : copy.notOnFile} />
        </dl>
      </section>

      {readOnly ? (
        <>
          {/* What is ruled out and until when, as facts. A record with neither shows neither. */}
          {item.excluded.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="m-0 text-micro text-fg-3">{copy.notFor}</h3>
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {item.excluded.map((category) => (
                  <li key={category} className="flex">
                    <Chip size="lg">{copy.category[category]}</Chip>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {item.until !== null ? (
            <section className="flex flex-col gap-1.5">
              <h3 className="m-0 text-micro text-fg-3">{copy.until}</h3>
              <p className="m-0 text-body text-fg-1">{changedOn(`${item.until}T00:00:00.000Z`)}</p>
              {passed ? <p className="m-0 text-label text-fg-3">{copy.untilPassed}</p> : null}
            </section>
          ) : null}
        </>
      ) : (
        <>
        <section className="flex flex-col gap-2">
          <h3 id={notForId} className="m-0 text-micro text-fg-3">
            {copy.notFor}
          </h3>
          <div role="group" aria-labelledby={notForId} className="flex flex-wrap gap-1.5">
            {LIKENESS_EXCLUSIONS.map((category) => (
              <Chip key={category} size="lg" selected={item.excluded.includes(category)} onClick={() => save((record) => ({ excluded: withToggled(record.excluded, category) }))}>
                {copy.category[category]}
              </Chip>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label htmlFor={untilId} className="m-0 text-micro text-fg-3">
            {copy.until}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id={untilId}
              ref={dateRef}
              type="date"
              className="field w-[168px]"
              value={draft}
              min={today}
              onChange={(e) => onDate(e.target.value)}
              onBlur={onDateBlur}
              aria-describedby={`${untilId}-note`}
            />
            {item.until !== null ? (
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  save({ until: null });
                  // The button leaves with the date: the focus goes to the field it belonged to.
                  dateRef.current?.focus();
                }}
              >
                {copy.clearDate}
              </Button>
            ) : null}
          </div>
          <p id={`${untilId}-note`} className="m-0 text-label text-fg-3" data-until={passed ? 'passed' : item.until === null ? 'open' : 'set'}>
            {passed ? copy.untilPassed : copy.untilNote}
          </p>
        </section>

        </>
      )}

      <p className="m-0 flex flex-wrap gap-x-2 border-t border-rule-1 pt-4 text-label text-fg-3">
        <span>{copy.example}</span>
        {item.updatedAt ? <span>{copy.changed(changedOn(item.updatedAt))}</span> : null}
      </p>
    </div>
  );
}

/** The drawer with one creator's record. Null: closed. Focus goes back to what opened it. */
export function LikenessSheet({ item, onClose }: { item: LikenessRosterItem | null; onClose: () => void }) {
  return (
    <Sheet open={item !== null} onOpenChange={(open) => (open ? undefined : onClose())} title={copy.title}>
      {item ? <LikenessPanel item={item} /> : null}
    </Sheet>
  );
}
