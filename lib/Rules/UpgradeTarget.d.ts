import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * The type `unit` would become if it were upgraded now, or `null` for none. Asked by whatever upgrades a unit or says
 *  what it upgrades to; the first answer that isn't `null`, by priority, wins (`upgradeTargetOf`).
 */
export declare class UpgradeTarget extends Rule<[Unit], typeof Unit | null> {}
export default UpgradeTarget;
