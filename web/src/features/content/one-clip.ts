// One clip at a time. Every video a page shows (a player, a tile of the wall) joins this set; a
// clip that starts pauses the others, so a page never runs two.
const clips = new Set<HTMLVideoElement>();

/** Adds a clip to the page's set. Returns the function that takes it out again. */
export function joinClips(video: HTMLVideoElement): () => void {
  clips.add(video);
  return () => {
    clips.delete(video);
  };
}

/** True while a clip other than this one is running. */
export function othersRunning(video: HTMLVideoElement | null = null): boolean {
  for (const other of clips) if (other !== video && !other.paused) return true;
  return false;
}

/** Pauses every running clip but this one. Call it when this one starts. */
export function pauseOthers(video: HTMLVideoElement): void {
  for (const other of clips) if (other !== video && !other.paused) other.pause();
}
