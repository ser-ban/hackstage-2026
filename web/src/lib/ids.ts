import { nanoid } from 'nanoid';

/** prefix + "_" + 10 nanoid characters, e.g. off_V1StGXR8_Z. */
export function newId(prefix: 'off' | 'cmp'): string {
  return `${prefix}_${nanoid(10)}`;
}
