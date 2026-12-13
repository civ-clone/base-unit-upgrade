import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  UnitImprovementRegistry,
  instance as unitImprovementRegistryInstance,
} from '@civ-clone/core-unit-improvement/UnitImprovementRegistry';
import {
  UpgradeCause,
  UpgradeCauseFilter,
  UpgradeCausePattern,
  causeFilter,
} from './UpgradeCause';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Unit from '@civ-clone/core-unit/Unit';
import UnitImprovement from '@civ-clone/core-unit-improvement/UnitImprovement';
import Upgraded from './Rules/Upgraded';

/** The id `registerUpgradedEmit` gives the one rule that emits `unit:upgraded`, unless it's given another. */
export const UPGRADED_EMIT_RULE = 'base-unit-upgrade:unit/upgraded/emit';

// The rules `registerUpgradedEmit` has made, so it can tell whether a registry has one, whatever its id, and the id it
//  gave each registry's, so that a rule that replaces it by id (`RuleRegistry#replace`) still counts as the emitter.
const emitters = new WeakSet<Upgraded>(),
  emitterIds = new WeakMap<RuleRegistry, string>();

/** An effect: takes the unit's unit improvements of any of `Improvements` away. */
export const loseImprovements =
  (
    Improvements: readonly (typeof UnitImprovement)[],
    unitImprovementRegistry: UnitImprovementRegistry
  ) =>
  (unit: Unit): void =>
    unitImprovementRegistry.unregister(
      ...unitImprovementRegistry
        .getByUnit(unit)
        .filter((unitImprovement: UnitImprovement): boolean =>
          Improvements.some(
            (Improvement: typeof UnitImprovement): boolean =>
              unitImprovement instanceof Improvement
          )
        )
    );

/**
 * An effect: emits `unit:upgraded` with the unit, its old type, its new type and, when there is one, the upgrade's
 *  cause.
 */
export const emitUpgraded =
  (engine: Engine) =>
  (unit: Unit, from: typeof Unit, cause?: UpgradeCause): void => {
    if (cause === undefined) {
      engine.emit('unit:upgraded', unit, from, unit.sourceClass());

      return;
    }

    engine.emit('unit:upgraded', unit, from, unit.sourceClass(), cause);
  };

/**
 * Registers the one `Upgraded` rule that emits `unit:upgraded`, as `id` (default `UPGRADED_EMIT_RULE`), unless
 *  `ruleRegistry` has one already (registered here, under any id, or a rule that has since replaced it by its id), so
 *  that a rule set and an add-on that both upgrade
 *  units can each ask for it and a unit is announced once. A rule set passes an id of its own to keep its rules under
 *  its own prefix. It runs at `Low` priority, after the `Upgraded` rules that change the unit (at the default
 *  priority), so a client hears of the unit as they leave it. Returns whether it registered the rule.
 */
export const registerUpgradedEmit = (
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  engine: Engine = engineInstance,
  id: string = UPGRADED_EMIT_RULE
): boolean => {
  const registeredId = emitterIds.get(ruleRegistry);

  if (
    (registeredId !== undefined &&
      ruleRegistry.getById(registeredId) !== null) ||
    ruleRegistry.entries().some((rule): boolean => emitters.has(rule))
  ) {
    return false;
  }

  const rule = new Upgraded(id, new Low(), new Effect(emitUpgraded(engine)));

  emitters.add(rule);
  emitterIds.set(ruleRegistry, id);
  ruleRegistry.register(rule);

  return true;
};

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
   *  `registerUpgradedEmit` instead, so that a unit is announced once however many packages upgrade units.
   */
  emit?: boolean;
  engine?: Engine;
  unitImprovementRegistry?: UnitImprovementRegistry;
}

/**
 * The `Upgraded` rules, in this order: lose `loses` (when there are any), then emit `unit:upgraded` (unless `emit` is
 *  `false`), for a client's notice. Ids are `<prefix>/lose-improvements` and `<prefix>/emit`.
 */
export const upgradedRules = (
  prefix: string,
  {
    loses = [],
    cause,
    emit = true,
    engine = engineInstance,
    unitImprovementRegistry = unitImprovementRegistryInstance,
  }: UpgradedRulesOptions = {}
): Upgraded[] => [
  ...(loses.length > 0
    ? [
        new Upgraded(
          `${prefix}/lose-improvements`,
          ...(cause === undefined
            ? []
            : [
                new Criterion(
                  (
                    unit: Unit,
                    from: typeof Unit,
                    upgradeCause?: UpgradeCause
                  ): boolean => causeFilter(cause)(upgradeCause)
                ),
              ]),
          new Effect(loseImprovements(loses, unitImprovementRegistry))
        ),
      ]
    : []),
  ...(emit
    ? [new Upgraded(`${prefix}/emit`, new Effect(emitUpgraded(engine)))]
    : []),
];

export default upgradedRules;
