/** One upgrade's run of the `Upgraded` rules. */
export type UpgradePass = object;
/** Runs `run` as a pass of its own, and returns what it returns. */
export declare const inPass: <T>(run: () => T) => T;
/** The pass the `Upgraded` rules are running in, or `undefined` outside `upgradeUnit`. */
export declare const currentPass: () => UpgradePass | undefined;
