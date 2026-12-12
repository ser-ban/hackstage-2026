import type { BriefTemplate, SampleBrief } from '@shared/contracts';

/**
 * Which saved sample brief a template tile fills. A saved sample answers at once with its saved
 * result, so a tile always gives a brief that can be sent as it is.
 *
 * By kind of template: a product launch is the energy drink (`s01`, the stage brief) in Romanian
 * and the skincare launch (`s03`) in English; an event is the summer festival (`s05`); an app is
 * the delivery app (`s04`); a song release is the new single (`s02`); the ambassador tile takes the
 * one sample left, the cat food brand that wants long YouTube videos (`s06`, thin coverage). A
 * sample exists in one language only, so three tiles of each set fill a brief in the other one.
 */
const SAMPLE_OF: Record<string, string> = {
  t_launch_ro: 's01',
  t_launch_en: 's03',
  t_event_ro: 's05',
  t_event_en: 's05',
  t_app_ro: 's04',
  t_app_en: 's04',
  t_song_ro: 's02',
  t_song_en: 's02',
  t_ambassador_ro: 's06',
  t_ambassador_en: 's06',
};

/** The saved sample a tile fills, or null: then the tile fills its own template, brackets and all. */
export function sampleForTemplate(template: Pick<BriefTemplate, 'id'>, samples: readonly SampleBrief[]): SampleBrief | null {
  const id = SAMPLE_OF[template.id];
  return (id && samples.find((sample) => sample.id === id)) || null;
}
