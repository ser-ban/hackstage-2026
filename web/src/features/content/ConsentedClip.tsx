import { cn, useConsentedClip } from '@/lib';
import { Overline, Surface } from '@/ui';
import { ClipPlayer } from './ClipPlayer';
import { copy } from './copy';
import './content.css';

// The one heading of this block. Checked against docs/16-copy-rules.md.
const HEADING = 'A real creator, with consent';

/**
 * The one saved talking clip of a real person who agreed to it (docs/15-content-addon.md section
 * 14): the clip in the phone frame with its note as the tag on the frame, the person's name and
 * the lines beside it. The label "Fictional example" does not apply here: the label of this clip
 * is the note. Renders nothing when there is no clip.
 */
export function ConsentedClip({ className }: { className?: string }) {
  const clip = useConsentedClip().data;
  if (!clip?.available || !clip.url) return null;
  const name = clip.displayName ?? '';
  return (
    <section className={cn('flex flex-col gap-3', className)} data-consented-clip="" aria-labelledby="consented-clip-title">
      <Overline as="h2" rule>
        <span id="consented-clip-title">{HEADING}</span>
      </Overline>
      <Surface level={2} padding="none" className="grid rounded-lg md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="stage-well flex justify-center rounded-t-lg border-b border-rule-1 p-5 md:rounded-l-lg md:rounded-tr-none md:border-b-0 md:border-r md:p-6">
          <ClipPlayer url={clip.url} label={name} tags={clip.note ? [clip.note] : []} talking cues={clip.cues} className="consented-frame" />
        </div>
        <figure className="m-0 flex min-w-0 flex-col justify-center gap-4 p-5 md:px-10 md:py-8">
          {clip.voiceover.length > 0 ? (
            <>
              <Overline as="span">{copy.voiceover}</Overline>
              <blockquote className="relative m-0 flex flex-col pl-5 text-[22px] font-[540] leading-[31px] tracking-[-0.02em] text-fg-1 lg:text-[26px] lg:leading-[36px] xl:text-[30px] xl:leading-[41px]">
                <span aria-hidden="true" className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-gradient-to-b from-rule-3 via-rule-3 to-rule-1" />
                {clip.voiceover.map((line, i) => (
                  <span key={i} className="text-balance">
                    {line}
                  </span>
                ))}
              </blockquote>
            </>
          ) : null}
          <figcaption className="pl-5 text-h2 text-fg-1">{name}</figcaption>
        </figure>
      </Surface>
    </section>
  );
}
