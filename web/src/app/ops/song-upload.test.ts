import { describe, expect, it } from 'vitest';
import { songTarget } from './song-upload';

describe('songTarget', () => {
  it('turns a file name into the name the server accepts', () => {
    expect(songTarget('Summer Single (Excerpt).MP3')).toEqual({ name: 'summer-single-excerpt.mp3', type: 'audio/mpeg' });
    expect(songTarget('refren_vară 2026.m4a')).toEqual({ name: 'refren-vara-2026.m4a', type: 'audio/mp4' });
    expect(songTarget('clip.mp4')).toEqual({ name: 'clip.mp4', type: 'audio/mp4' });
    expect(songTarget('---.mp3')).toEqual({ name: 'song.mp3', type: 'audio/mpeg' });
  });

  it('keeps the base to 40 characters and matches the server pattern', () => {
    const long = songTarget(`${'very-long-title-'.repeat(6)}.mp3`);
    expect(long?.name).toMatch(/^[a-z0-9-]{1,40}\.(mp3|m4a|mp4)$/);
    expect(long?.name.length).toBeLessThanOrEqual(44);
  });

  it('refuses other kinds of file', () => {
    expect(songTarget('song.wav')).toBeNull();
    expect(songTarget('notes.txt')).toBeNull();
    expect(songTarget('noextension')).toBeNull();
  });
});
