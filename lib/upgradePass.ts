import { Engine } from '@civ-clone/core-engine/Engine';
import Unit from '@civ-clone/core-unit/Unit';
import { UpgradeCause } from './UpgradeCause';

// The upgrades `upgradeUnit` is running the `Upgraded` rules for, innermost last, each with the announcements its
//  emit rules asked for. They are sent once the rules have all run, so a client hears of each unit as every rule left
//  it, and once for each engine, however many emit rules asked (base-unit-upgrade#3). Internal: not part of the
//  package's API.

type Announcement = [
  engine: Engine,
  unit: Unit,
  from: typeof Unit,
  to: typeof Unit,
  cause: UpgradeCause | undefined
];

const passes: Announcement[][] = [];

/** Emits `unit:upgraded`: `(unit, from, to, cause)`, or `(unit, from, to)` when there is no cause, as 0.1 did. */
export const emitNow = (
  engine: Engine,
  unit: Unit,
  from: typeof Unit,
  to: typeof Unit,
  cause?: UpgradeCause
): void => {
  if (cause === undefined) {
    engine.emit('unit:upgraded', unit, from, to);

    return;
  }

  engine.emit('unit:upgraded', unit, from, to, cause);
};

/**
 * Asks for `unit:upgraded` to be emitted when the current pass ends. Returns `false` outside `upgradeUnit`, where the
 *  caller emits at once. The same unit, types and engine asked for twice in a pass are announced once.
 */
export const announce = (
  engine: Engine,
  unit: Unit,
  from: typeof Unit,
  to: typeof Unit,
  cause?: UpgradeCause
): boolean => {
  const pass = passes[passes.length - 1];

  if (pass === undefined) {
    return false;
  }

  if (
    !pass.some(
      ([asked, upgraded, was, is]): boolean =>
        asked === engine && upgraded === unit && was === from && is === to
    )
  ) {
    pass.push([engine, unit, from, to, cause]);
  }

  return true;
};

/**
 * Runs `run` as a pass of its own, then sends what its emit rules asked for, in the order they asked. Nothing is sent
 *  if `run` throws. If a listener throws, the rest are still sent and the first error is thrown after.
 */
export const inPass = <T>(run: () => T): T => {
  const pass: Announcement[] = [];

  passes.push(pass);

  let result: T;

  try {
    result = run();
  } finally {
    passes.pop();
  }

  // A listener that throws doesn't stop the rest being told: the first error is thrown once they all have been.
  const errors: unknown[] = [];

  pass.forEach((announcement) => {
    try {
      emitNow(...announcement);
    } catch (error) {
      errors.push(error);
    }
  });

  if (errors.length > 0) {
    throw errors[0];
  }

  return result;
};
