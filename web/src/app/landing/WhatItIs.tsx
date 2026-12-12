import { Bridge } from './Bridge';
import { copy } from './copy';
import { Reveal } from './Reveal';

/**
 * What it is, drawn: the line of docs/18-dna.md as the title, the bridge diagram, and the four
 * values as a quiet row under it.
 */
export function WhatItIs() {
  return (
    <section className="ld-section" aria-labelledby="ld-line">
      <Reveal as="h2" mode="self" id="ld-line" className="ld-title ld-title-line">
        {copy.line}
      </Reveal>
      <Bridge />
      <Reveal as="ul" className="ld-values">
        {copy.values.map((value) => (
          <li key={value}>{value}</li>
        ))}
      </Reveal>
    </section>
  );
}
