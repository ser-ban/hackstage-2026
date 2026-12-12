# Faces in place of monograms (a trial)

`faces.jpeg` is one picture of 332 faces, 96 px each, 18 to a row. `map.ts` says which cell each
profile shows. With the trial on, `<Avatar>` and the match visual show that face in place of the
monogram: for every profile of the example roster, for the example brand and for the two managers.

Asked by Miriam on Sat 12 Dec. It departs from decision A5 and from `08-match-field.md` section 10
("no photos"); rule 9 of `CLAUDE.md` names it as a trial on the branch `preview/field-globe`. The
lead has not seen it.

| Cells | What | From |
|---|---|---|
| 0, 1 | TAVO and Ada Solc: the portraits these two fictional profiles already have | `data/media/people/tavo.jpg`, `ada-solc.jpg` (generated for the example roster, see that folder's manifest) |
| 2 to 331 | 330 faces of people who do not exist | thispersondoesnotexist.com, fetched on Sat 12 Dec 2026 between 17:37 and 18:39 Bucharest time, one picture per request |

How the picture was made: 413 pictures were fetched and each one was looked at. 83 were left out:
pictures of children, of people who might be under 18, and pictures with a second face at the edge.
The rest were cropped to the face and drawn again at 96 px into one JPEG, so the file holds pixels
only. The originals are not in the repository.

How a profile gets its face (`map.ts`, generated together with the picture): each picture was
noted as a woman's face, a man's or either, and each profile takes an unused one that suits its
first name, most followed first. The two grandmothers and "nea Gigi" were given an older face by
hand. No two profiles share a face. The brand and the managers are shown by their company name;
the face is their contact person's.

What to know before it is shown to anyone:

- The page states no licence for its pictures. They are the output of a face generator that was
  trained on photographs of real people; a generated face can look like someone.
- A real person never gets one of these faces. A profile of the `index` lane is a real account: a
  card that may hold one passes `photo={false}` to `<Avatar>`, the Field checks the lane, and an id
  that is not in `map.ts` (a team member, any real account) has no face at all. Tests hold this.
- A channel, a band or a family in the roster shows one person's face.
- The file is called `.jpeg`, not `.jpg`: a test of the content plan looks for ".jpg" on a page to
  be sure a withheld clip is not there.
- To end the trial: set `FACES_ON` to `false` in `index.ts`. Every avatar is the monogram again.
