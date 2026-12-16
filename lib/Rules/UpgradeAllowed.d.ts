import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * Whether `unit` may become `Target` as things stand, such as whether its player has what one needs. Asked of what the
 *  `UpgradeTarget` rules, or a unit table, answer, whatever upgrades the unit: one `false` stops it (`mayUpgrade`).
 */
export declare class UpgradeAllowed extends Rule<
  [Unit, typeof Unit],
  boolean
> {}
export default UpgradeAllowed;
