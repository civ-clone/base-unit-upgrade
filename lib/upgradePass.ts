// The upgrades `upgradeUnit` is running the `Upgraded` rules for, innermost last, so that an emitter can tell whether
//  another has already announced this one (base-unit-upgrade#3). Internal: not part of the package's API.

/** One upgrade's run of the `Upgraded` rules. */
export type UpgradePass = object;

const passes: UpgradePass[] = [];

/** Runs `run` as a pass of its own, and returns what it returns. */
export const inPass = <T>(run: () => T): T => {
  passes.push({});

  try {
    return run();
  } finally {
    passes.pop();
  }
};

/** The pass the `Upgraded` rules are running in, or `undefined` outside `upgradeUnit`. */
export const currentPass = (): UpgradePass | undefined =>
  passes[passes.length - 1];
