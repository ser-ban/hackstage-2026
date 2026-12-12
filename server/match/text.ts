// Text helpers shared by the parser and the matcher. Every comparison goes through `norm`.
import { normalizeText } from "../../shared/format";

/** NFD, combining marks stripped, lowercase (the one normalisation of the plain-code tier). */
export const norm = normalizeText;

/** Normalised words: letters and digits only. */
export function tokens(text: string): string[] {
  return norm(text).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Normalised text with single spaces and no punctuation, padded for phrase search. */
export function padded(text: string): string {
  return ` ${tokens(text).join(" ")} `;
}

/**
 * Does a dictionary term occur? "term$" must equal a whole word; a term with a space or a hyphen is
 * a phrase (its last word may continue); any other term is a word prefix.
 */
export function termHit(term: string, words: string[], paddedText: string): number {
  const exact = term.endsWith("$");
  const body = (exact ? term.slice(0, -1) : term).replace(/-/g, " ");
  if (body.includes(" ")) {
    const at = paddedText.indexOf(` ${body}${exact ? " " : ""}`);
    return at < 0 ? -1 : paddedText.slice(0, at).split(" ").length - 1;
  }
  return words.findIndex((word) => (exact ? word === body : word.startsWith(body)));
}

const ENDINGS = ["urilor", "ilor", "elor", "ului", "uri", "ele", "ii", "ul", "le", "ei", "a", "e", "i", "u", "s"];

/** A crude stem so "festivaluri" meets "festival" and "scena" meets "scenele". */
export function stem(word: string): string {
  for (const ending of ENDINGS) {
    if (word.endsWith(ending) && word.length - ending.length >= 4) return word.slice(0, -ending.length);
  }
  return word;
}

/** City comparison form, with the alias Bucharest = București. */
export function cityKey(city: string): string {
  const key = tokens(city).join(" ");
  return key === "bucharest" ? "bucuresti" : key;
}

export function sameCity(a: string, b: string): boolean {
  const x = cityKey(a);
  const y = cityKey(b);
  if (x === "" || y === "") return false;
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `);
}
