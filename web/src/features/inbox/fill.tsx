import { Fragment, type ReactNode } from 'react';

/** Fills the `{slot}` marks of a copy string with nodes (amounts as `Money`), keeping the sentence in copy.ts. */
export function fill(template: string, slots: Record<string, ReactNode>): ReactNode[] {
  return template
    .split(/(\{\w+\})/)
    .filter((part) => part !== '')
    .map((part, i) => {
      const name = /^\{(\w+)\}$/.exec(part)?.[1];
      return <Fragment key={i}>{name !== undefined && name in slots ? slots[name] : part}</Fragment>;
    });
}
