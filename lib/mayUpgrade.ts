import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import UpgradeAllowed from './Rules/UpgradeAllowed';

/** Whether no `UpgradeAllowed` rule refuses `unit` becoming `Target`. With no such rules, it may. */
export const mayUpgrade = (
  unit: Unit,
  Target: typeof Unit,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): boolean =>
  ruleRegistry
    .process(UpgradeAllowed, unit, Target)
    .every((allowed: boolean): boolean => allowed !== false);

export default mayUpgrade;
