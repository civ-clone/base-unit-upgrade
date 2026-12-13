import Wonder from '@civ-clone/core-wonder/Wonder';

declare global {
  /**
   * What can upgrade a unit, by kind, with what each kind carries. A plugin adds its own by declaration merging:
   *
   * ```ts
   * declare global {
   *   interface UpgradeCauseMap {
   *     promotion: { line: string };
   *   }
   * }
   * ```
   */
  interface UpgradeCauseMap {
    /** A Wonder upgraded it for free, as Civilization II's Leonardo's Workshop does. */
    wonder: { Wonder: typeof Wonder };
    /** Its player paid `cost` gold for it. */
    paid: { cost: number };
  }
}

export type UpgradeCauseKind = keyof UpgradeCauseMap;

/** Why a unit was upgraded: `{ kind: 'wonder', Wonder }`, `{ kind: 'paid', cost }`, or a plugin's own kind. */
export type UpgradeCause = {
  [Kind in UpgradeCauseKind]: { kind: Kind } & UpgradeCauseMap[Kind];
}[UpgradeCauseKind];

/** A cause to match: its kind, and any of what that kind carries, e.g. `{ kind: 'wonder', Wonder: LeonardosWorkshop }`. */
export type UpgradeCausePattern = {
  [Kind in UpgradeCauseKind]: { kind: Kind } & Partial<UpgradeCauseMap[Kind]>;
}[UpgradeCauseKind];

/** Whether a rule applies to an upgrade with this cause. A caller of base-unit-upgrade 0.1 gives none (`undefined`). */
export type UpgradeCauseFilter = (cause: UpgradeCause | undefined) => boolean;

/** The cause of an upgrade a Wonder gives. */
export const wonderCause = (WonderType: typeof Wonder): UpgradeCause => ({
  kind: 'wonder',
  Wonder: WonderType,
});

/** Whether `cause` is of `pattern`'s kind and has the same value for each other key `pattern` gives. */
export const matchesCause = (
  pattern: UpgradeCausePattern,
  cause: UpgradeCause | undefined
): boolean =>
  cause !== undefined &&
  Object.entries(pattern).every(
    ([key, value]: [string, unknown]): boolean =>
      (cause as unknown as Record<string, unknown>)[key] === value
  );

/** A filter from a pattern (see `matchesCause`), or the filter itself. */
export const causeFilter = (
  cause: UpgradeCausePattern | UpgradeCauseFilter
): UpgradeCauseFilter =>
  typeof cause === 'function'
    ? cause
    : (candidate: UpgradeCause | undefined): boolean =>
        matchesCause(cause, candidate);
