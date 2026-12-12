# Faces for the match visual (a trial)

`faces.jpeg` is one picture of 64 faces, 96 px each, 8 to a row. On level 3 of the Field a candidate
of the example roster is drawn with one of them instead of its monogram (`../faces.ts`).

Asked by Miriam on Sat 12 Dec. It departs from decision A5 and from `08-match-field.md` section 10
("no photos"); rule 9 of `CLAUDE.md` names it as a trial on the branch `preview/field-globe`. The
lead has not seen it.

| Cells | What | From |
|---|---|---|
| 0, 1 | TAVO and Ada Solc: the portraits these two fictional profiles already have | `data/media/people/tavo.jpg`, `ada-solc.jpg` (generated for the example roster, see that folder's manifest) |
| 2 to 63 | 62 faces of people who do not exist | thispersondoesnotexist.com, fetched on Sat 12 Dec 2026 between 17:37 and 18:17 Bucharest time, one picture per request |

How the picture was made: 74 pictures were fetched, each was opened and looked at, and 12 were left
out (six showed children and six showed people who might be under 18). The rest were cropped to the face and drawn again at 96 px into one JPEG, so the file holds
pixels only. The originals were not kept in the repository.

What to know before it is shown to anyone:

- The page states no licence for its pictures. They are the output of a face generator that was
  trained on photographs of real people; a generated face can look like someone.
- A face is given by the profile's id, not by its name, so a face may not suit the name beside it.
- Only the Field shows faces. The cards, the inbox and the documents still show the monogram.
- A profile of the `index` lane is a real account and never gets a face (`assignFaces`, tested).
- To end the trial: set `FACES_ON` to `false` in `../faces.ts`, or delete this folder and that file's
  import.
