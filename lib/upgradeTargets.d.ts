import { AdvanceType, UnitType, UpgradeOptions } from './upgradeTarget';
import { RequirementRegistry } from '@civ-clone/core-requirement/RequirementRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import UpgradeTarget from './Rules/UpgradeTarget';
/**
 * The type `unit` would become if it were upgraded now: the first answer of the `UpgradeTarget` rules, by priority,
 *  that isn't `null`. `null` when none answers, or when an `UpgradeAllowed` rule refuses that one (`mayUpgrade`).
 */
export declare const upgradeTargetOf: (
  unit: Unit,
  ruleRegistry?: RuleRegistry
) => UnitType | null;
/** An `UpgradeTarget` rule that answers from a rule set's unit table, as `upgradeTarget` does. */
export declare const tableTargets: (
  id: string,
  options: UpgradeOptions
) => UpgradeTarget;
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
export declare const replacedByTargets: (
  id: string,
  { hasAdvance, requirementRegistry, accept }: ReplacedByTargetsOptions
) => UpgradeTarget;
