// One clip at a time. Every video a page shows (a player, a tile of the wall) joins this set; a
// clip that starts pauses the others, so a page never runs two.
const clips = new Set<HTMLVideoElement>();
// A clip whose picture rests on its last frame while its sound finishes (timeline.ts) is still
// running, though its video element is paused. It is asked to stop with this event.
const resting = new Set<HTMLVideoElement>();
export const YIELD_EVENT = 'clip-yield';

/** Says that this clip is, or is no longer, running on its last frame. */
export function setResting(video: HTMLVideoElement, on: boolean): void {
  if (on) resting.add(video);
  else resting.delete(video);
}

/** Adds a clip to the page's set. Returns the function that takes it out again. */
export function joinClips(video: HTMLVideoElement): () => void {
  clips.add(video);
  return () => {
    clips.delete(video);
    resting.delete(video);
  };
}

/** True while a clip other than this one is running. */
export function othersRunning(video: HTMLVideoElement | null = null): boolean {
  for (const other of clips) if (other !== video && (!other.paused || resting.has(other))) return true;
  return false;
}

/** Pauses every running clip but this one. Call it when this one starts. */
export function pauseOthers(video: HTMLVideoElement): void {
  for (const other of clips) {
    if (other === video) continue;
    if (!other.paused) other.pause();
    else if (resting.has(other)) other.dispatchEvent(new Event(YIELD_EVENT));
  }
}
