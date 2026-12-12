// Lab-only channel into the Field. A React context, not global state: /brand never provides it.
import { createContext } from 'react';

export interface FieldDebug {
  /** Lab override of the canvas level (0 forces the DOM level). */
  level?: number;
  /** Minimum degrade step, 0 to 3. */
  degradeStep?: number;
  /** Off: the ladder never steps down on its own (for measuring a fixed step). */
  autoDegrade?: boolean;
  /** Treat the viewer as preferring reduced motion. */
  reducedMotion?: boolean;
  /** Every painted frame: interval since the previous frame, script time of this one, current degrade step. */
  onFrame?: (intervalMs: number, scriptMs: number, step: number) => void;
  /** Once, when the canvas chunk has loaded. */
  onChunk?: (loadMs: number) => void;
  /** The level that is actually drawing changed (0 = DOM). */
  onLevel?: (level: number) => void;
}

export const FieldDebugContext = createContext<FieldDebug | null>(null);
