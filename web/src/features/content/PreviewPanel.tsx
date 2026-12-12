import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AudioLines, Captions, CircleAlert, Clapperboard, FileCheck, History, Hourglass, Mic, Music2, ScanFace, type LucideIcon } from 'lucide-react';
import type { ContentPreview, LikenessConsent } from '@shared/contracts';
import { cn } from '@/lib';
import { Button, Meter, PhoneFrame, Sheen, Skeleton } from '@/ui';
import { ClipPlayer } from './ClipPlayer';
import { likenessCopy, previewCopy as copy } from './copy';
import { faceLabel, soundLabels, voiceLabel } from './preview';
// Captions drawn over the clip (docs/15-content-addon.md, "Captions on preview clips").
import { STUDIO_CAPTIONS, type PlayerCaptionStyle } from './captions/captions';
import { CaptionStyleLine } from './captions/PlayerCaptions';
import './content.css';

export interface PreviewPanelProps {
  preview: ContentPreview;
  /** The concept's on-screen texts, drawn over the player as HTML. They are never part of the clip. */
  onScreenText: string[];
  /** The server can make or serve a preview right now: the button may exist. */
  canStart: boolean;
  onStart: () => void;
  starting?: boolean;
  /**
   * `stage`: the preview is the main thing on the page. The player stands in the phone frame on
   * the left and everything else is the right column: `header` first, then `children` (the
   * concept's text), then what the clip was made from. Used while a preview renders or plays.
   * Default `card`: the control that starts a preview, inside the concept's card.
   */
  size?: 'card' | 'stage';
  header?: ReactNode;
  children?: ReactNode;
  /** The caption style of this player. Default: the plain preset of the studio, which has no creator. */
  captionStyle?: PlayerCaptionStyle;
  /** Called when the clip's sound starts or stops. */
  onSoundChange?: (on: boolean) => void;
  /** The creator's consent level, as the plan carries it: one more line beside a clip that plays. The studio has no creator and passes none. */
  consent?: LikenessConsent;
  /**
   * The brand's side of a finished preview the manager has not shared: who shares it. The frame
   * is a placeholder and the page holds nothing of the clip (the server has not sent it).
   */
  waitingFor?: string;
  /**
   * The brand's view of the stage: the creator's name. The panel is then titled "Try before you buy"
   * with one line under it. The manager's view passes none and keeps the concept's own header first.
   */
  tryFor?: string;
  /** The clip starts on its own only while no other clip of the page runs (the studio, under its wall). */
  yields?: boolean;
}

// The fixed label of rule 4, one tag per sentence, on the frame of the player.
const sentences = (line: string) =>
  line
    .split('.')
    .map((part) => part.trim())
    .filter(Boolean);
const LABEL_TAGS = sentences(copy.label);

/** A slot inside a concept's card: the place of the control that starts or restarts a preview. */
function Slot({ children, ...rest }: { children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md bg-tint-1 p-2.5 shadow-[inset_0_0_0_1px_var(--rule-1)]" {...rest}>
      {children}
    </div>
  );
}

/**
 * How far a preview is, as a share: there is no progress from the provider, so the bar follows the
 * time it usually takes ("two to four minutes") and never reaches the end on its own.
 */
function useWaitShare(active: boolean): number {
  const [share, setShare] = useState(0.04);
  useEffect(() => {
    if (!active) return undefined;
    const started = Date.now();
    const timer = window.setInterval(() => setShare(0.04 + 0.9 * (1 - Math.exp(-(Date.now() - started) / 75_000))), 1_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return share;
}

function Fact({ icon: Icon, children, ...rest }: { icon: LucideIcon; children: ReactNode } & React.HTMLAttributes<HTMLLIElement>) {
  return (
    <li className="flex min-w-0 items-start gap-2 text-label text-fg-2" {...rest}>
      <Icon aria-hidden="true" size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-fg-3" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/**
 * Layer 2: the generated preview of one concept. The button exists only when a preview is
 * available; then the rendering state, then the player. The clip is muted, loops, and has no
 * native controls, so there is no download control. The fixed label is on the frame. A talking
 * clip carries its own voice: the sound control turns it on and the clip keeps looping. A line
 * says what the person on camera was made from.
 */
export function PreviewPanel({ preview, onScreenText, canStart, onStart, starting = false, size = 'card', header, children, captionStyle = STUDIO_CAPTIONS, onSoundChange, consent, waitingFor, tryFor, yields = false }: PreviewPanelProps) {
  const stage = size === 'stage';
  const cues = preview.captions ?? [];
  // One retry after a failure; a second failure leaves the message without a button.
  const [retried, setRetried] = useState(false);
  const waiting = preview.status === 'queued' || preview.status === 'rendering';
  const share = useWaitShare(waiting);
  // The brand waits for the manager to share a finished preview. A clip that arrives while the
  // page is open rises into the frame; one that is there when the page opens is simply there.
  const withheld = preview.status === 'ready' && waitingFor !== undefined;
  const sawWithheld = useRef(false);
  if (withheld) sawWithheld.current = true;

  if (preview.status === 'none') {
    if (!canStart) return null;
    return (
      <Slot data-preview="none">
        <span aria-hidden="true" className="h-9 w-[21px] shrink-0 rounded-[5px] border border-dashed border-rule-3" />
        {/* The one primary action of this state: a concept is approved and generated media is allowed. */}
        <Button onClick={onStart} loading={starting} iconLeft={<Clapperboard aria-hidden="true" />}>
          {copy.generate}
        </Button>
      </Slot>
    );
  }

  if (preview.status === 'failed') {
    return (
      <Slot data-preview="failed" role="status">
        <p className="m-0 flex flex-1 items-center gap-2 text-label text-fg-1">
          <CircleAlert aria-hidden="true" size={14} className="shrink-0 text-state-no" />
          {preview.failure === 'voice_unavailable' ? copy.failedVoice : copy.failed}
        </p>
        {canStart && !retried ? (
          <Button
            variant="ghost"
            size="sm"
            loading={starting}
            onClick={() => {
              setRetried(true);
              onStart();
            }}
          >
            {copy.retry}
          </Button>
        ) : null}
      </Slot>
    );
  }

  const talking = preview.clipKind === 'talking';
  const face = talking ? faceLabel(preview) : null;
  // The lines about the sound: a talking clip names its voice; a faceless clip its voice, bed or song, when it has sound.
  const voice = voiceLabel(preview);
  const sound = talking ? (voice ? [voice] : []) : preview.audioUrl || preview.bedUrl ? soundLabels(preview) : [];

  const player = waiting ? (
    <div className={cn('flex min-w-0 flex-col items-center gap-3', stage ? 'stage-frame' : 'w-[200px]')} data-under="status" role="status" aria-busy="true">
      <PhoneFrame width="100%">
        {/* The still the clip is made from, as soon as there is one. */}
        {preview.posterUrl ? (
          <>
            <img src={preview.posterUrl} alt="" className="h-full w-full object-cover opacity-80" />
            <span aria-hidden="true" className="clip-wait absolute inset-0" />
          </>
        ) : (
          <Skeleton shape="block" width="100%" height="100%" className="rounded-none" />
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap gap-1 bg-gradient-to-b from-black/55 to-transparent p-2.5 pb-7">
          {LABEL_TAGS.map((tag) => (
            <span key={tag} className="clip-tag">
              {tag}
            </span>
          ))}
        </div>
      </PhoneFrame>
      <div className="lift-1 flex w-full flex-col gap-2 rounded-md px-3 py-2.5">
        <Sheen className="text-label">{copy.rendering}</Sheen>
        <Meter label={copy.rendering} valueText={copy.takes} value={share} tone="match" />
        <p className="m-0 text-[12px] font-[420] leading-4 text-fg-3">{copy.takes}</p>
      </div>
    </div>
  ) : withheld ? (
    <div className={cn('flex min-w-0 flex-col items-center gap-3', stage ? 'stage-frame' : 'w-[200px]')} data-under="line" role="status">
      <PhoneFrame width="100%">
        <div aria-hidden="true" className="clip-held flex h-full w-full items-center justify-center">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-tint-1 text-fg-3 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.06)]">
            <Hourglass size={16} strokeWidth={1.8} />
          </span>
        </div>
      </PhoneFrame>
      <p className="lift-1 m-0 w-full rounded-md px-3 py-2.5 text-label text-fg-2">{copy.waitingFor(waitingFor)}</p>
    </div>
  ) : (
    <ClipPlayer
      url={preview.url}
      poster={preview.posterUrl}
      label={copy.label}
      tags={LABEL_TAGS}
      tagsHidden
      talking={talking}
      audioUrl={preview.audioUrl}
      // A song excerpt runs on while the clip loops; a voice or a bed shares the clip's timeline.
      soundRunsOn={preview.music}
      bedUrl={preview.bedUrl}
      cues={cues}
      captionStyle={captionStyle}
      onScreenText={onScreenText}
      onSoundChange={onSoundChange}
      yields={yields}
      className={cn(stage ? 'stage-frame' : 'w-[200px]', sawWithheld.current && 'rise')}
    />
  );

  // What the clip is and what it was made from, said in words beside the player.
  const facts =
    waiting || withheld ? null : (
      <ul className="m-0 grid list-none gap-x-6 gap-y-2 p-0 sm:grid-cols-2" data-voice={preview.voice ?? undefined} data-bed={preview.bed ? '' : undefined}>
        {preview.saved ? <Fact icon={History}>{copy.saved}</Fact> : null}
        {face ? (
          <Fact icon={ScanFace} data-face={preview.face ?? undefined}>
            {face}
          </Fact>
        ) : null}
        {consent ? (
          <Fact icon={FileCheck} data-consent={consent}>
            {likenessCopy.onRecord[consent]}
          </Fact>
        ) : null}
        {sound.map((line) => (
          <Fact key={line} icon={line === copy.bed ? AudioLines : line === copy.music ? Music2 : Mic}>
            {line}
          </Fact>
        ))}
        {cues.length > 0 ? (
          <Fact icon={Captions}>
            <CaptionStyleLine style={captionStyle} className="m-0" />
          </Fact>
        ) : null}
      </ul>
    );

  if (!stage) {
    return (
      <div data-preview={waiting ? preview.status : withheld ? 'withheld' : 'ready'} className="flex flex-col items-center gap-3">
        {player}
        {facts}
      </div>
    );
  }

  return (
    <div data-preview={waiting ? preview.status : withheld ? 'withheld' : 'ready'} className="grid lg:grid-cols-[auto_minmax(0,1fr)]">
      <div className="stage-well flex justify-center rounded-t-lg border-b border-rule-1 p-5 lg:rounded-l-lg lg:rounded-tr-none lg:border-b-0 lg:border-r lg:p-6">{player}</div>
      <div className="flex min-w-0 flex-col gap-4 p-5">
        {tryFor ? (
          <div className="flex flex-col gap-1 border-b border-rule-1 pb-4" data-try="">
            <h2 className="m-0 text-h2 text-fg-1">{copy.tryTitle}</h2>
            <p className="m-0 text-label text-fg-2">{copy.tryLine(tryFor)}</p>
          </div>
        ) : null}
        {header}
        {children}
        {facts ? <div className="mt-auto border-t border-rule-1 pt-4">{facts}</div> : null}
      </div>
    </div>
  );
}
