import { Engine } from '@civ-clone/core-engine/Engine';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { UnitImprovementRegistry } from '@civ-clone/core-unit-improvement/UnitImprovementRegistry';
import {
  UpgradeCause,
  UpgradeCauseFilter,
  UpgradeCausePattern,
} from './UpgradeCause';
import Unit from '@civ-clone/core-unit/Unit';
import UnitImprovement from '@civ-clone/core-unit-improvement/UnitImprovement';
import Upgraded from './Rules/Upgraded';
/** The id `registerUpgradedEmit` gives the one rule that emits `unit:upgraded`, unless it's given another. */
export declare const UPGRADED_EMIT_RULE =
  'base-unit-upgrade:unit/upgraded/emit';
/** An effect: takes the unit's unit improvements of any of `Improvements` away. */
export declare const loseImprovements: (
  Improvements: readonly (typeof UnitImprovement)[],
  unitImprovementRegistry: UnitImprovementRegistry
) => (unit: Unit) => void;
/**
 * An effect: emits `unit:upgraded` with the unit, its old type, its new type and, when there is one, the upgrade's
 *  cause. Within one `upgradeUnit`, only the first such effect to run emits, so a registry with more than one (a set's
 *  `upgradedRules` emit as well as `registerUpgradedEmit`'s) still announces each upgrade once.
 */
export declare const emitUpgraded: (
  engine: Engine
) => (unit: Unit, from: typeof Unit, cause?: UpgradeCause) => void;
/**
 * Registers the one `Upgraded` rule that emits `unit:upgraded`, as `id` (default `UPGRADED_EMIT_RULE`), so that a rule
 *  set and an add-on that both upgrade units can each ask for it and a unit is announced once. It doesn't register one
 *  when `ruleRegistry` has had one before: one this registered, under any id, even if it has since been replaced (by
 *  its id, or by a rule with none) or disabled; one from `upgradedRules`; or any rule with the id `id`, which the
 *  registry would refuse as a duplicate and which is taken to be the set's own. A rule set passes an id of its own to
 *  keep its rules under its own prefix. It runs at `Low` priority, after the `Upgraded` rules that change the unit (at
 *  the default priority), so a client hears of the unit as they leave it. Returns whether it registered the rule.
 */
export declare const registerUpgradedEmit: (
  ruleRegistry?: RuleRegistry,
  engine?: Engine,
  id?: string
) => boolean;
export interface UpgradedRulesOptions {
  /**
   * The unit improvements an upgraded unit loses. The original clears the veteran flag and nothing else (OpenCiv2
   *  `civ_leonardo_upgrade`: `flags & ~UNITF_VETERAN`), so a fortified unit stays fortified.
   */
  loses?: readonly (typeof UnitImprovement)[];
  /**
   * Only upgrades with this cause lose `loses`: a pattern, such as `{ kind: 'wonder', Wonder: LeonardosWorkshop }`, or
   *  a filter. Default: every upgrade, whatever its cause.
   */
  cause?: UpgradeCausePattern | UpgradeCauseFilter;
  /**
   * Whether to include `<prefix>/emit`, as base-unit-upgrade 0.1 always did. Pass `false` and call
   *  `registerUpgradedEmit` instead, which keeps the rules to one emitter. Either way a unit is announced once per
   *  upgrade: `registerUpgradedEmit` counts this rule as the emitter, and two emitters in one upgrade emit once.
   */
  emit?: boolean;
  engine?: Engine;
  unitImprovementRegistry?: UnitImprovementRegistry;
}
/**
 * The `Upgraded` rules, in this order: lose `loses` (when there are any), then emit `unit:upgraded` (unless `emit` is
 *  `false`), for a client's notice. Ids are `<prefix>/lose-improvements` and `<prefix>/emit`.
 */
export declare const upgradedRules: (
  prefix: string,
  { loses, cause, emit, engine, unitImprovementRegistry }?: UpgradedRulesOptions
) => Upgraded[];
export default upgradedRules;
