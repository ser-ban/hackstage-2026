// A rough count of Romanian syllables, enough to tell a fragment from a sentence. A run of vowels
// that is a diphthong or a triphthong counts once, any other pair twice; a final "i" after a
// consonant is not a syllable of its own ("București", "ochi"). Brand words that are read the
// English way are listed. Ported from the study of 12 Dec (docs/15-content-addon.md section 21).
const VOWELS = "aăâeiîouy";
const ONE_SOUND = new Set(["ea", "oa", "ia", "ie", "io", "iu", "ua", "uă", "ai", "ei", "oi", "ui", "au", "eu", "ou", "ău", "âi", "îi", "ii", "eau", "iau", "iei", "ioa", "eai", "uu"]);
const AS_SPOKEN: Record<string, number> = { energy: 3, hackstage: 2 };

export function syllablesOfWord(word: string): number {
  // A number is read as a word: two syllables is close enough for "1" to "10".
  if (/\d/.test(word)) return 2;
  const w = word.toLocaleLowerCase("ro").replace(/ş/g, "ș").replace(/ţ/g, "ț").replace(/[^a-zăâîșț]/g, "");
  if (w === "") return 0;
  if (AS_SPOKEN[w] !== undefined) return AS_SPOKEN[w];
  let count = 0;
  for (let i = 0; i < w.length; ) {
    if (!VOWELS.includes(w[i])) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < w.length && VOWELS.includes(w[j])) j += 1;
    const run = w.slice(i, j);
    count += run.length === 1 || ONE_SOUND.has(run) ? 1 : run.length <= 3 ? 2 : 3;
    i = j;
  }
  // The final non-syllabic "i".
  if (w.length > 2 && w.endsWith("i") && !VOWELS.includes(w[w.length - 2]) && count > 1) count -= 1;
  return Math.max(count, 1);
}

export function syllablesOf(text: string): number {
  return text.split(/\s+/).reduce((sum, word) => sum + syllablesOfWord(word), 0);
}
