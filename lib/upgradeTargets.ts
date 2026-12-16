import {
  AdvanceType,
  UnitType,
  UpgradeOptions,
  upgradeTarget,
} from './upgradeTarget';
import {
  Requirement,
  Target,
  met,
} from '@civ-clone/core-requirement/Requirement';
import {
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Advance from '@civ-clone/core-science/Advance';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import UpgradeTarget from './Rules/UpgradeTarget';
import { mayUpgrade } from './mayUpgrade';

/**
 * The type `unit` would become if it were upgraded now: the first answer of the `UpgradeTarget` rules, by priority,
 *  that isn't `null`. `null` when none answers, or when an `UpgradeAllowed` rule refuses that one (`mayUpgrade`).
 */
export const upgradeTargetOf = (
  unit: Unit,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): UnitType | null => {
  const Target = ruleRegistry
    .process(UpgradeTarget, unit)
    .find(
      (Target: UnitType | null | void): Target is UnitType =>
        typeof Target === 'function'
    );

  return Target !== undefined && mayUpgrade(unit, Target, ruleRegistry)
    ? Target
    : null;
};

/** An `UpgradeTarget` rule that answers from a rule set's unit table, as `upgradeTarget` does. */
export const tableTargets = (
  id: string,
  options: UpgradeOptions
): UpgradeTarget =>
  new UpgradeTarget(
    id,
    new Effect((unit: Unit): UnitType | null => upgradeTarget(unit, options))
  );

const isAdvance = (target: Target): target is AdvanceType =>
  typeof target === 'function' &&
  (target === Advance || target.prototype instanceof Advance);

const isUnitType = (target: Target): target is UnitType =>
  typeof target === 'function' && target.prototype instanceof Unit;

export interface ReplacedByTargetsOptions {
  /** Whether `player` has `Advance`. */
  hasAdvance: (player: Player, Advance: AdvanceType) => boolean;
  /** Default: core-requirement's instance. Pass the game's `requirements`. */
  requirementRegistry?: RequirementRegistry;
  /**
   * Whether `unit` may become `Target`, for a rule set or add-on that narrows the path the entries give (to targets of
   *  the same role, say). Default: any.
   */
  accept?: (unit: Unit, Target: UnitType) => boolean;
}

/**
 * An `UpgradeTarget` rule that answers from a game's requirement entries: a unit whose type is obsolete for its player
 *  (an `obsoletedBy` entry met by the player's advances) becomes the first type its `replacedBy` entries name whose
 *  `requires` entries the player's advances meet, and which `accept` allows.
 *
 * Only advances are weighed. An `obsoletedBy` entry that needs anything else (a `Condition`, a Wonder) never counts as
 *  met, so the unit isn't taken to be obsolete by it. A `requires` target that isn't an advance (where the unit may be
 *  built, such as a coastal city) counts as met: it says where a unit is built, not what it may become.
 */
export const replacedByTargets = (
  id: string,
  {
    hasAdvance,
    requirementRegistry = requirementRegistryInstance,
    accept = (): boolean => true,
  }: ReplacedByTargetsOptions
): UpgradeTarget =>
  new UpgradeTarget(
    id,
    new Effect((unit: Unit): UnitType | null => {
      const player = unit.player(),
        Type = unit.sourceClass<UnitType>(),
        known = (target: Target): boolean =>
          isAdvance(target) && hasAdvance(player, target);

      if (
        !requirementRegistry
          .for(Type, 'obsoletedBy')
          .some((entry: Requirement): boolean => met(entry, known))
      ) {
        return null;
      }

      return (
        requirementRegistry
          .for(Type, 'replacedBy')
          .flatMap((entry: Requirement): Target[] => [...entry.targets])
          .filter(isUnitType)
          .find(
            (Target: UnitType): boolean =>
              requirementRegistry
                .for(Target, 'requires')
                .every((entry: Requirement): boolean =>
                  met(
                    entry,
                    (target: Target): boolean =>
                      !isAdvance(target) || hasAdvance(player, target)
                  )
                ) && accept(unit, Target)
          ) ?? null
      );
    })
  );
