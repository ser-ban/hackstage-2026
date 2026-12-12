// One timeline per clip. A faceless clip is a picture (the video) and a sound that belongs to it
// (the spoken lines, the sound bed) in separate files. They can differ in length: a voice of seven
// seconds over a clip of five. The viewer must get one clip all the same: the picture never
// starts again while the voice is still speaking, and the position line runs once from the start
// to the end of the longer of the two. So the timeline is as long as the longer part; when the
// picture is the shorter one it rests on its last frame until the sound has ended, and then both
// start again together. A song excerpt is not part of the clip: it runs on while the clip loops.

/** Two lengths this close are one length: encoders round to a frame, and an mp3 pads its end. */
export const SAME_LENGTH_SECONDS = 0.15;

/**
 * The length of the clip as the viewer gets it, in seconds: the longer of the picture and the
 * sound tracks that belong to it. A track whose length is not known yet (null, NaN) is left out.
 */
export function timelineSeconds(video: number, tracks: ReadonlyArray<number | null | undefined>): number {
  if (!(video > 0)) return 0;
  let total = video;
  for (const track of tracks) {
    if (typeof track === 'number' && Number.isFinite(track) && track > total + SAME_LENGTH_SECONDS) total = track;
  }
  return total;
}

/** True when the picture ends before the timeline does: it then rests on its last frame. */
export function holdsLastFrame(video: number, total: number): boolean {
  return video > 0 && total > video + SAME_LENGTH_SECONDS;
}

/** The picture's own time at a position of the timeline: it stops at its end. */
export function pictureSeconds(position: number, video: number): number {
  return Math.max(0, Math.min(position, video));
}

/** The picture at rest on its last frame while the sound finishes. */
export interface Tail {
  /** `performance.now()` when the rest began or was resumed. */
  since: number;
  /** Seconds of the tail already played before `since`. */
  elapsed: number;
  running: boolean;
}

/** The position on the timeline, in seconds: the picture's own clock, then the tail's. */
export function positionSeconds(videoTime: number, video: number, tail: Tail | null, now: number): number {
  if (!tail) return videoTime;
  return video + tail.elapsed + (tail.running ? Math.max(0, now - tail.since) / 1000 : 0);
}
