// A trial, asked by Miriam on Sat 12 Dec (CLAUDE.md rule 9, docs/19-frontend-reference.md
// sections 6 and 8): a profile of the example roster shows a face instead of its monogram,
// everywhere. Every face is of a person who does not exist; README.md in this folder says where
// they come from. A real account is never in the table and never gets a face.
import atlasUrl from './faces.jpeg';
import { FACE_OF } from './map';

export { FACE_CELL, FACE_COLS, FACE_COUNT, FACE_ROWS } from './map';

/** The one switch of the trial. Off: every avatar is the monogram again. */
export const FACES_ON = true;

/** The picture that holds every face. */
export const facesUrl: string = atlasUrl;

/** The cell of `faces.jpeg` a profile shows, or -1 when it has none (then it shows its monogram). */
export function faceCell(id: string): number {
  if (!FACES_ON) return -1;
  const cell = FACE_OF[id];
  return cell === undefined ? -1 : cell;
}
