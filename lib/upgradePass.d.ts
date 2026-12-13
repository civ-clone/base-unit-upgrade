import { Engine } from '@civ-clone/core-engine/Engine';
import Unit from '@civ-clone/core-unit/Unit';
import { UpgradeCause } from './UpgradeCause';
/** Emits `unit:upgraded`: `(unit, from, to, cause)`, or `(unit, from, to)` when there is no cause, as 0.1 did. */
export declare const emitNow: (
  engine: Engine,
  unit: Unit,
  from: typeof Unit,
  to: typeof Unit,
  cause?: UpgradeCause
) => void;
/**
 * Asks for `unit:upgraded` to be emitted when the current pass ends. Returns `false` outside `upgradeUnit`, where the
 *  caller emits at once. The same unit, types and engine asked for twice in a pass are announced once.
 */
export declare const announce: (
  engine: Engine,
  unit: Unit,
  from: typeof Unit,
  to: typeof Unit,
  cause?: UpgradeCause
) => boolean;
/**
 * Runs `run` as a pass of its own, then sends what its emit rules asked for, in the order they asked. Nothing is sent
 *  if `run` throws. If a listener throws, the rest are still sent and the first error is thrown after.
 */
export declare const inPass: <T>(run: () => T) => T;
