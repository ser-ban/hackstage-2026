import { describe, expect, it } from 'vitest';
import { holdsLastFrame, pictureSeconds, positionSeconds, SAME_LENGTH_SECONDS, timelineSeconds } from './timeline';

describe('one timeline for picture and sound', () => {
  it('is as long as the longer of the picture and the sound that belongs to it', () => {
    // The case of the demo: a clip of five seconds under a voice of seven.
    expect(timelineSeconds(5, [7.03])).toBe(7.03);
    expect(timelineSeconds(7, [5.54, 7.03])).toBe(7);
    expect(timelineSeconds(8, [6.69])).toBe(8);
    expect(timelineSeconds(8, [6.69, 8.04])).toBe(8);
    // A length that is not known yet is left out; with no picture there is no timeline.
    expect(timelineSeconds(6, [null, undefined, Number.NaN])).toBe(6);
    expect(timelineSeconds(0, [7])).toBe(0);
    expect(timelineSeconds(Number.NaN, [7])).toBe(0);
  });

  it('an mp3 that pads its end by a frame or two is not a longer sound', () => {
    expect(SAME_LENGTH_SECONDS).toBe(0.15);
    expect(timelineSeconds(6, [6.03])).toBe(6);
    expect(holdsLastFrame(6, timelineSeconds(6, [6.03]))).toBe(false);
    expect(holdsLastFrame(5, timelineSeconds(5, [7.03]))).toBe(true);
    expect(holdsLastFrame(8, timelineSeconds(8, [6.69]))).toBe(false);
  });

  it('the picture stops at its end while the position runs on to the end of the sound', () => {
    expect(pictureSeconds(3.2, 5)).toBe(3.2);
    expect(pictureSeconds(6.4, 5)).toBe(5);
    expect(pictureSeconds(-1, 5)).toBe(0);
    // While the picture plays, its own clock is the position.
    expect(positionSeconds(3.2, 5, null, 10_000)).toBe(3.2);
    // At rest on the last frame: the picture's length, what was played of the rest, and the time since.
    expect(positionSeconds(5, 5, { since: 10_000, elapsed: 0, running: true }, 10_800)).toBeCloseTo(5.8, 5);
    expect(positionSeconds(5, 5, { since: 10_000, elapsed: 0.5, running: true }, 11_000)).toBeCloseTo(6.5, 5);
    // Paused in the rest: the position stands still.
    expect(positionSeconds(5, 5, { since: 10_000, elapsed: 0.5, running: false }, 99_000)).toBe(5.5);
  });

  it('over one loop the position goes from the start to the end once: it never returns to zero under the voice', () => {
    const video = 5;
    const total = timelineSeconds(video, [7.03]);
    const seen: number[] = [];
    // The picture plays for five seconds, then rests for two.
    for (let t = 0; t < video; t += 0.5) seen.push(positionSeconds(t, video, null, 0));
    const rest = { since: 0, elapsed: 0, running: true };
    for (let ms = 0; video + ms / 1000 < total; ms += 500) seen.push(positionSeconds(video, video, rest, ms));
    expect(seen[0]).toBe(0);
    expect(seen.every((at, i) => i === 0 || at > (seen[i - 1] as number))).toBe(true);
    expect(seen.at(-1)).toBeGreaterThan(6.9);
    expect(seen.at(-1)).toBeLessThan(total);
  });
});
