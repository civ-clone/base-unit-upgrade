import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
/** Whether no `UpgradeAllowed` rule refuses `unit` becoming `Target`. With no such rules, it may. */
export declare const mayUpgrade: (
  unit: Unit,
  Target: typeof Unit,
  ruleRegistry?: RuleRegistry
) => boolean;
export default mayUpgrade;
