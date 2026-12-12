import { Fragment, useState, type ReactNode } from 'react';
import type { Concept, ContentPlan } from '@shared/contracts';
import { cn } from '@/lib';
import { AiMark, Button, Chip, Quote, Surface } from '@/ui';
import { copy, formatLabel } from './copy';

export interface ConceptCardProps {
  concept: Concept;
  source: ContentPlan['source'];
  /** `approved`: the violet ring. `dimmed`: another concept was approved. */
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
  className?: string;
}

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-body text-fg-3">{label}</span>
      {children}
    </div>
  );
}

/** One concept of the content plan. Model-written sentences carry the AI mark; templates do not. */
export function ConceptCard({ concept, source, state, approvedBy, onApprove, approving = false, disabled = false, preview, stage, className }: ConceptCardProps) {
  const mark = source === 'ai' ? 'ai' : 'template';
  // One primary button at a time: the approve button of the card the pointer or the focus is on.
  const [active, setActive] = useState(false);

  const header = (
    <header className="flex flex-col items-start gap-2">
      <Chip size="lg">{formatLabel[concept.format]}</Chip>
      <h2 className="m-0 text-h3 text-fg-1">{concept.title}</h2>
      {state === 'approved' ? <p className="m-0 text-body text-match-fg">{copy.approvedBy(approvedBy)}</p> : null}
      {onApprove ? (
        <Button variant={active ? 'ink' : 'ghost'} onClick={onApprove} loading={approving} disabled={disabled} className="mt-1">
          {copy.approve}
        </Button>
      ) : null}
    </header>
  );

  const text = (
    <>
      <Part label={copy.hook}>
        <p className="m-0 text-body-lg text-fg-1">
          <AiMark source={mark}>{concept.hook}</AiMark>
        </p>
      </Part>

      <Part label={copy.voiceover}>
        {/* Up to three spoken lines, each of which may wrap: the quote shows all of them. */}
        <Quote className="[&>blockquote]:![-webkit-line-clamp:9]">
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

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {concept.beats.map((beat, i) => (
          <li key={i} className="flex gap-3 text-body text-fg-2">
            <span aria-hidden="true" className="w-4 shrink-0 text-fg-3 tabular-nums">
              {i + 1}
            </span>
            <AiMark source={mark}>{beat}</AiMark>
          </li>
        ))}
      </ol>

      <Part label={copy.onScreen}>
        <div className="flex flex-wrap gap-2">
          {concept.onScreenText.map((line, i) => (
            <Chip key={i} tone="evidence" size="lg" title={line}>
              {line}
            </Chip>
          ))}
        </div>
      </Part>

      <Part label={copy.caption}>
        <p className="m-0 text-body text-fg-1">
          <AiMark source={mark}>{concept.caption}</AiMark>
        </p>
      </Part>

      <Part label={copy.sound}>
        <p className="m-0 text-body text-fg-2">
          <AiMark source={mark}>{concept.sound}</AiMark>
        </p>
      </Part>

      <Part label={copy.whyItFits}>
        <p className="m-0 text-body text-fg-2">
          <AiMark source={mark}>{concept.whyItFits}</AiMark>
        </p>
      </Part>
    </>
  );

  return (
    <Surface
      as="article"
      level={state === 'approved' ? 2 : 1}
      selected={state === 'approved'}
      data-concept={concept.id}
      data-state={state}
      data-layout={stage ? 'stage' : 'card'}
      aria-label={concept.title}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      className={cn('flex flex-col gap-4 transition-opacity duration-move ease-stage', state === 'dimmed' && 'opacity-50', className)}
    >
      {stage ? (
        stage({ header, text })
      ) : (
        <>
          {header}
          {preview}
          {text}
        </>
      )}
    </Surface>
  );
}
