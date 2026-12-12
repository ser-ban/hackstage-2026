import { useRef } from 'react';

/**
 * Internal to Sheet and Dialog. They are controlled and have no Radix trigger, so the element
 * that had focus when `open` turned true is remembered here and focused again on close.
 */
export function useOpener(open: boolean): (event: Event) => void {
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== 'undefined') {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  wasOpen.current = open;
  return (event) => {
    const el = opener.current;
    if (el && el.isConnected) {
      event.preventDefault();
      el.focus();
    }
  };
}
