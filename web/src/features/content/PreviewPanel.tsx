import { useRef, useState } from 'react';
import type { ContentPreview } from '@shared/contracts';
import { cn } from '@/lib';
import { Button, Skeleton } from '@/ui';
import { previewCopy as copy } from './copy';
import { faceLabel, soundLabels, voiceLabel } from './preview';
// Captions drawn over the clip (docs/15-content-addon.md, "Captions on preview clips").
import { STUDIO_CAPTIONS, type PlayerCaptionStyle } from './captions/captions';
import { CaptionStyleLine, CaptionToggle, PlayerCaptions } from './captions/PlayerCaptions';

export interface PreviewPanelProps {
  preview: ContentPreview;
  /** The concept's on-screen texts, drawn over the player as HTML. They are never part of the clip. */
  onScreenText: string[];
  /** The server can make or serve a preview right now: the button may exist. */
  canStart: boolean;
  onStart: () => void;
  starting?: boolean;
  /**
   * `stage`: the preview is the main thing on the page. The player is 300 x 534 on the left and
   * everything else is the right column: `header` first, then the labels and controls, then
   * `children` (the concept's text). Used while a preview renders or plays. Default `card`.
   */
  size?: 'card' | 'stage';
  header?: React.ReactNode;
  children?: React.ReactNode;
  /** The caption style of this player. Default: the plain preset of the studio, which has no creator. */
  captionStyle?: PlayerCaptionStyle;
}

/** The bed of a live preview plays about 18 dB under the voice. */
const BED_VOLUME = 0.13;

/** A 9:16 frame at a fixed width, so the card does not jump between states. */
function Frame({ stage, children }: { stage: boolean; children: React.ReactNode }) {
  return (
    <div data-preview-frame="" className={cn('relative shrink-0 overflow-hidden rounded-md bg-surface-3', stage ? 'h-[534px] w-[300px]' : 'aspect-[9/16] w-[200px]')}>
      {children}
    </div>
  );
}

/**
 * Layer 2: the generated preview of one concept. The button exists only when a preview is
 * available; then the rendering state, then the player. The clip is muted, loops, and has no
 * controls, so there is no download control. The fixed label sits beside the player. A talking
 * clip carries its own voice: "Sound on" plays it once with sound, and under the fixed label a
 * line says what the person on camera was made from.
 */
export function PreviewPanel({ preview, onScreenText, canStart, onStart, starting = false, size = 'card', header, children, captionStyle = STUDIO_CAPTIONS }: PreviewPanelProps) {
  const stage = size === 'stage';
  // Captions are on until the viewer switches them off; the choice is not stored.
  const [captionsOn, setCaptionsOn] = useState(true);
  const cues = preview.captions ?? [];
  // One retry after a failure; a second failure leaves the message without a button.
  const [retried, setRetried] = useState(false);
  // The spoken lines play only after a click on "Sound on": never on their own.
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  // A live preview's sound bed is its own track, played quietly under the voice.
  const bedRef = useRef<HTMLAudioElement>(null);
  // A talking clip has the voice in it: the sound control unmutes the clip itself.
  const talking = preview.clipKind === 'talking';
  const quiet = (video: HTMLVideoElement) => {
    video.muted = true;
    video.loop = true;
    setSoundOn(false);
    void video.play().catch(() => undefined);
  };
  const toggleTalk = () => {
    const video = videoRef.current;
    if (!video) return;
    if (soundOn) return quiet(video);
    // The lines once from the start, with sound; afterwards the clip loops muted again.
    video.currentTime = 0;
    video.muted = false;
    video.loop = false;
    void video.play().then(
      () => setSoundOn(true),
      () => quiet(video),
    );
  };
  const toggleSound = () => {
    const audio = audioRef.current;
    const bed = bedRef.current;
    // The lines lead; with no voice the bed plays alone.
    const lead = audio ?? bed;
    if (!lead) return;
    if (soundOn) {
      audio?.pause();
      bed?.pause();
      setSoundOn(false);
      return;
    }
    // Start the sound and the clip together.
    lead.currentTime = 0;
    if (videoRef.current) videoRef.current.currentTime = 0;
    if (bed) {
      bed.volume = BED_VOLUME;
      bed.currentTime = 0;
      if (bed !== lead) void bed.play().catch(() => undefined);
    }
    void lead.play().then(
      () => setSoundOn(true),
      () => setSoundOn(false),
    );
  };
  const soundEnded = () => {
    bedRef.current?.pause();
    setSoundOn(false);
  };

  if (preview.status === 'none') {
    if (!canStart) return null;
    return (
      <div data-preview="none">
        {/* The one primary action of this state: a concept is approved and generated media is allowed. */}
        <Button onClick={onStart} loading={starting}>
          {copy.generate}
        </Button>
      </div>
    );
  }

  if (preview.status === 'failed') {
    return (
      <div data-preview="failed" className="flex flex-wrap items-center gap-3" role="status">
        <p className="m-0 text-body text-fg-1">{copy.failed}</p>
        {canStart && !retried ? (
          <Button
            variant="ghost"
            loading={starting}
            onClick={() => {
              setRetried(true);
              onStart();
            }}
          >
            {copy.retry}
          </Button>
        ) : null}
      </div>
    );
  }

  // The right column: in a card, the labels beside the small player; on the stage, the concept's
  // header first, then the labels and controls, then the concept's text.
  const side = (info: React.ReactNode) =>
    stage ? (
      <div className="flex min-w-0 flex-col gap-4 py-1">
        {header}
        <div className="flex min-w-0 flex-col gap-1">{info}</div>
        {children}
      </div>
    ) : (
      <div className="flex min-w-0 flex-col gap-1">{info}</div>
    );
  const layout = stage ? 'grid grid-cols-[300px_minmax(0,1fr)] items-start gap-6' : 'grid grid-cols-[200px_minmax(0,1fr)] gap-4';

  if (preview.status === 'queued' || preview.status === 'rendering') {
    return (
      <div data-preview={preview.status} className={layout} role="status" aria-busy="true">
        <Frame stage={stage}>
          <Skeleton shape="block" width="100%" height="100%" className="rounded-none" />
        </Frame>
        {side(
          <>
            <p className="m-0 text-body-lg text-fg-1">{copy.rendering}</p>
            <p className="m-0 text-body text-fg-3">{copy.takes}</p>
          </>,
        )}
      </div>
    );
  }

  const hasSound = Boolean(preview.audioUrl || preview.bedUrl);
  return (
    <div data-preview="ready" className={layout}>
      <Frame stage={stage}>
        {preview.url ? (
          <video
            ref={videoRef}
            src={preview.url}
            poster={preview.posterUrl ?? undefined}
            muted={!talking || !soundOn}
            loop={!talking || !soundOn}
            onEnded={talking ? (event) => quiet(event.currentTarget) : undefined}
            autoPlay
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(event) => event.preventDefault()}
            aria-label={copy.label}
            className="h-full w-full object-cover"
          />
        ) : null}
        {captionsOn && cues.length > 0 ? <PlayerCaptions media={videoRef} cues={cues} style={captionStyle} /> : null}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[5%] flex flex-col items-center gap-1 px-2">
          {/* With captions on, the on-screen texts stay on the card and leave the frame. */}
          {(captionsOn && cues.length > 0 ? [] : onScreenText).map((text, i) => (
            <span key={i} className="max-w-full rounded-sm bg-black/70 px-2 py-0.5 text-center text-body text-white">
              {text}
            </span>
          ))}
        </div>
      </Frame>
      {side(
        <>
          <p className="m-0 text-body text-fg-1">{copy.label}</p>
          {talking && faceLabel(preview) ? (
            <p className="m-0 text-body text-fg-1" data-face={preview.face ?? undefined}>
              {faceLabel(preview)}
            </p>
          ) : null}
          {preview.saved ? <p className="m-0 text-body text-fg-3">{copy.saved}</p> : null}
          {cues.length > 0 ? <CaptionToggle on={captionsOn} onChange={setCaptionsOn} /> : null}
          {talking ? (
            <div className="mt-2 flex flex-col items-start gap-2" data-voice={preview.voice ?? undefined}>
              {/* No separate audio element: the voice is the clip's own sound, off until asked for. */}
              <Button variant="ghost" onClick={toggleTalk} aria-pressed={soundOn}>
                {soundOn ? copy.soundOff : copy.soundOn}
              </Button>
              {voiceLabel(preview) ? <p className="m-0 text-body text-fg-3">{voiceLabel(preview)}</p> : null}
            </div>
          ) : hasSound ? (
            <div className="mt-2 flex flex-col items-start gap-2" data-voice={preview.voice ?? undefined} data-bed={preview.bed ? '' : undefined}>
              {/* The video stays muted; the sound is a separate track that the viewer switches on. */}
              {preview.audioUrl ? <audio ref={audioRef} src={preview.audioUrl} preload="none" onEnded={soundEnded} /> : null}
              {/* A live preview's bed: its own track, quiet under the voice. In a saved clip it is inside the file above. */}
              {preview.bedUrl ? <audio ref={bedRef} src={preview.bedUrl} preload="none" onEnded={preview.audioUrl ? undefined : soundEnded} /> : null}
              <Button variant="ghost" onClick={toggleSound} aria-pressed={soundOn}>
                {soundOn ? copy.soundOff : copy.soundOn}
              </Button>
              {soundLabels(preview).map((line) => (
                <p key={line} className="m-0 text-body text-fg-3">
                  {line}
                </p>
              ))}
            </div>
          ) : null}
          {/* On the stage the line belongs to the right column; in a card it runs under the player. */}
          {stage && cues.length > 0 ? <CaptionStyleLine style={captionStyle} className="m-0 mt-2 text-body text-fg-3" /> : null}
        </>,
      )}
      {!stage && cues.length > 0 ? <CaptionStyleLine style={captionStyle} className="col-span-2 m-0 text-body text-fg-3" /> : null}
    </div>
  );
}
