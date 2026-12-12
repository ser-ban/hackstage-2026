import { useRef, useState } from 'react';
import type { ContentPreview } from '@shared/contracts';
import { Button, Skeleton } from '@/ui';
import { previewCopy as copy } from './copy';
import { faceLabel, voiceLabel } from './preview';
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
  /** The caption style of this player. Default: the plain preset of the studio, which has no creator. */
  captionStyle?: PlayerCaptionStyle;
}

/** A 9:16 frame at a fixed width, so the card does not jump between states. */
function Frame({ children }: { children: React.ReactNode }) {
  return <div className="relative aspect-[9/16] w-[200px] shrink-0 overflow-hidden rounded-md bg-surface-3">{children}</div>;
}

/**
 * Layer 2: the generated preview of one concept. The button exists only when a preview is
 * available; then the rendering state, then the player. The clip is muted, loops, and has no
 * controls, so there is no download control. The fixed label sits beside the player. A talking
 * clip carries its own voice: "Sound on" plays it once with sound, and under the fixed label a
 * line says what the person on camera was made from.
 */
export function PreviewPanel({ preview, onScreenText, canStart, onStart, starting = false, captionStyle = STUDIO_CAPTIONS }: PreviewPanelProps) {
  // Captions are on until the viewer switches them off; the choice is not stored.
  const [captionsOn, setCaptionsOn] = useState(true);
  const cues = preview.captions ?? [];
  // One retry after a failure; a second failure leaves the message without a button.
  const [retried, setRetried] = useState(false);
  // The spoken lines play only after a click on "Sound on": never on their own.
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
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
    if (!audio) return;
    if (soundOn) {
      audio.pause();
      setSoundOn(false);
      return;
    }
    // Start the lines and the clip together.
    audio.currentTime = 0;
    if (videoRef.current) videoRef.current.currentTime = 0;
    void audio.play().then(
      () => setSoundOn(true),
      () => setSoundOn(false),
    );
  };

  if (preview.status === 'none') {
    if (!canStart) return null;
    return (
      <div data-preview="none">
        <Button variant="ghost" onClick={onStart} loading={starting}>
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

  if (preview.status === 'queued' || preview.status === 'rendering') {
    return (
      <div data-preview={preview.status} className="flex gap-4" role="status" aria-busy="true">
        <Frame>
          <Skeleton shape="block" width="100%" height="100%" className="rounded-none" />
        </Frame>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 text-body-lg text-fg-1">{copy.rendering}</p>
          <p className="m-0 text-body text-fg-3">{copy.takes}</p>
        </div>
      </div>
    );
  }

  return (
    <div data-preview="ready" className="grid grid-cols-[200px_minmax(0,1fr)] gap-4">
      <Frame>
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
      <div className="flex min-w-0 flex-col gap-1">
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
        ) : preview.audioUrl && preview.voice ? (
          <div className="mt-2 flex flex-col items-start gap-2" data-voice={preview.voice}>
            {/* The video stays muted; the lines are a separate track that the viewer switches on. */}
            <audio ref={audioRef} src={preview.audioUrl} preload="none" onEnded={() => setSoundOn(false)} />
            <Button variant="ghost" onClick={toggleSound} aria-pressed={soundOn}>
              {soundOn ? copy.soundOff : copy.soundOn}
            </Button>
            <p className="m-0 text-body text-fg-3">{voiceLabel(preview)}</p>
          </div>
        ) : null}
      </div>
      {cues.length > 0 ? <CaptionStyleLine style={captionStyle} className="col-span-2 m-0 text-body text-fg-3" /> : null}
    </div>
  );
}
