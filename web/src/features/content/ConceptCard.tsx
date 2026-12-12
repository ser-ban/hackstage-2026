import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Music2 } from 'lucide-react';
import type { Concept, ContentPlan } from '@shared/contracts';
import { cn } from '@/lib';
import { AiMark, Button, Chip, Overline, Quote, SignTick, Surface } from '@/ui';
import { copy, formatLabel } from './copy';
import './content.css';

export interface ConceptCardProps {
  concept: Concept;
  source: ContentPlan['source'];
  /** `approved`: the gold hairline and the tick. `dimmed`: another concept was approved. */
  state: 'open' | 'approved' | 'dimmed';
  /** The line under the title of the approved card. */
  approvedBy: string;
  /** Present only for the manager while nothing is approved: renders the button. */
  onApprove?: () => void;
  approving?: boolean;
  disabled?: boolean;
  /** Layer 2: the preview area of this concept (see PreviewPanel and preview.ts). Absent: nothing is rendered. */
  preview?: ReactNode;
  /**
   * While a preview renders or plays it is the main thing on the page: the card becomes two
   * columns, the player on the left and the concept on the right. The function gets the card's
   * header and its text and returns the whole layout (a PreviewPanel of size `stage`).
   */
  stage?: (parts: { header: ReactNode; text: ReactNode }) => ReactNode;
  /** Something at the end of the title row: the action of the state the card is in, or the line that says it is done. */
  action?: ReactNode;
  /**
   * Makes the card one that opens: the format, the title, the preview control and the hook show,
   * and one button at its foot shows or hides the rest (what is said, the shots, the on-screen
   * text, the caption, the sound, why it fits). The page holds which cards are open. Absent: the
   * whole concept is always on the card. It has no effect on the stage layout.
   */
  details?: { open: boolean; onToggle: () => void };
  className?: string;
}

function Part({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Overline as="span">{label}</Overline>
      {children}
    </div>
  );
}

/** One concept of the content plan. Model-written sentences carry the AI mark; templates do not. */
export function ConceptCard({ concept, source, state, approvedBy, onApprove, approving = false, disabled = false, preview, stage, action, details, className }: ConceptCardProps) {
  const mark = source === 'ai' ? 'ai' : 'template';
  const detailsId = useId();
  const showRest = details === undefined || details.open;
  // One primary button at a time: the approve button of the card the pointer or the focus is on.
  const [active, setActive] = useState(false);
  // The gold band crosses the card once, at the moment it is approved while the viewer watches.
  const seenOpen = useRef(state === 'open');
  useEffect(() => {
    if (state === 'open') seenOpen.current = true;
  }, [state]);
  const approved = state === 'approved';
  const signed = approved && seenOpen.current;
  const onStage = stage !== undefined;

  const header = (
    <header className="flex flex-col items-start gap-2">
      <div className="flex w-full items-center justify-between gap-3">
        <Chip>{formatLabel[concept.format]}</Chip>
        <span aria-hidden="true" className="text-figure-sm text-fg-4">
          {concept.id.replace('k', '0')}
        </span>
      </div>
      {action ? (
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className={cn('m-0 min-w-0 text-fg-1', onStage ? 'text-h1' : 'text-h2')}>{concept.title}</h2>
          {action}
        </div>
      ) : (
        <h2 className={cn('m-0 text-fg-1', onStage ? 'text-h1' : 'text-h2')}>{concept.title}</h2>
      )}
      {approved ? (
        <p className="m-0 flex items-center gap-1.5 text-label text-fg-1">
          <SignTick size={14} className="text-state-ok" />
          {copy.approvedBy(approvedBy)}
        </p>
      ) : null}
      {onApprove ? (
        <Button variant={active ? 'ink' : 'ghost'} onClick={onApprove} loading={approving} disabled={disabled} className="mt-1">
          {copy.approve}
        </Button>
      ) : null}
    </header>
  );

  const hook = (
    <Part label={copy.hook}>
      <p className={cn('m-0 text-body-lg text-fg-1', onStage && 'xl:text-[21px] xl:font-[480] xl:leading-[30px] xl:tracking-[-0.012em]')}>
        <AiMark source={mark}>{concept.hook}</AiMark>
      </p>
    </Part>
  );
  const voiceover = (
    <Part label={copy.voiceover}>
      {/* Up to three spoken lines, each of which may wrap: the quote shows all of them. */}
      <Quote clamp={false} className={onStage ? '[&>blockquote]:text-body xl:[&>blockquote]:text-body-lg' : '[&>blockquote]:text-body'}>
        <AiMark source={mark}>
          {concept.voiceover.map((line, i) => (
            <Fragment key={i}>
              {i > 0 ? <br /> : null}
              {line}
            </Fragment>
          ))}
        </AiMark>
      </Quote>
    </Part>
  );
  // The shots in order, as a timeline.
  const beats = (
    <ol className="m-0 flex list-none flex-col p-0">
      {concept.beats.map((beat, i) => (
        <li key={i} className={cn('beat text-body text-fg-2', onStage && 'xl:text-[15px] xl:leading-[22px]')}>
          <span aria-hidden="true" className="beat-node">
            {i + 1}
          </span>
          <span className="min-w-0">
            <AiMark source={mark}>{beat}</AiMark>
          </span>
        </li>
      ))}
    </ol>
  );
  const onScreen = (
    <Part label={copy.onScreen}>
      <div className="flex flex-wrap gap-1.5">
        {concept.onScreenText.map((line, i) => (
          <Chip key={i} tone="evidence" title={line}>
            {line}
          </Chip>
        ))}
      </div>
    </Part>
  );
  const caption = (
    <Part label={copy.caption}>
      <p className="m-0 text-body text-fg-1">
        <AiMark source={mark}>{concept.caption}</AiMark>
      </p>
    </Part>
  );
  const sound = (
    <Part label={copy.sound}>
      <p className="m-0 flex items-start gap-2 text-body text-fg-2">
        <Music2 aria-hidden="true" size={14} strokeWidth={1.8} className="mt-[3px] shrink-0 text-fg-3" />
        <span className="min-w-0">
          <AiMark source={mark}>{concept.sound}</AiMark>
        </span>
      </p>
    </Part>
  );
  const why = (
    <Part label={copy.whyItFits}>
      <p className="m-0 text-body text-fg-2">
        <AiMark source={mark}>{concept.whyItFits}</AiMark>
      </p>
    </Part>
  );

  // On the stage the text is two columns beside the player: what is filmed, then what goes with it.
  const text = onStage ? (
    <div className="grid gap-x-6 gap-y-4 border-t border-rule-1 pt-4 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4 xl:gap-5">
        {hook}
        {voiceover}
        {beats}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {onScreen}
        {caption}
        {sound}
        {why}
      </div>
    </div>
  ) : null;

  return (
    <Surface
      as="article"
      level={2}
      light={state !== 'dimmed'}
      padding="none"
      data-concept={concept.id}
      data-state={state}
      data-layout={onStage ? 'stage' : 'card'}
      aria-label={concept.title}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      className={cn(
        'relative flex flex-col transition-[opacity,box-shadow] duration-move ease-stage',
        onStage && 'rounded-lg',
        // Under the pointer: the ring one step brighter, with the pointer light.
        state === 'open' && 'hover:[--lift-ring:var(--rule-3)]',
        approved && '[--lift-ring:var(--money-rule)]',
        state === 'dimmed' && 'opacity-55',
        className,
      )}
    >
      {onStage ? (
        stage({ header, text })
      ) : (
        <>
          <div className="flex flex-1 flex-col gap-4 p-4">
            {header}
            {preview}
            {hook}
            {details === undefined ? (
              <>
                {voiceover}
                {beats}
                {onScreen}
                {caption}
                {sound}
              </>
            ) : details.open ? (
              <div id={detailsId} className="rise flex flex-col gap-4">
                {voiceover}
                {beats}
                {onScreen}
                {caption}
                {sound}
              </div>
            ) : null}
          </div>
          {showRest ? <div className="border-t border-rule-1 px-4 py-3">{why}</div> : null}
          {details ? (
            <button type="button" className="concept-more" aria-expanded={details.open} aria-controls={details.open ? detailsId : undefined} onClick={details.onToggle}>
              {details.open ? copy.hideDetails : copy.showDetails}
              <ChevronDown aria-hidden="true" size={16} strokeWidth={2.2} className="concept-more-chevron" />
            </button>
          ) : null}
        </>
      )}
      {approved ? <span aria-hidden="true" className="concept-gold" /> : null}
      {signed ? <span aria-hidden="true" className="sign" /> : null}
    </Surface>
  );
}
