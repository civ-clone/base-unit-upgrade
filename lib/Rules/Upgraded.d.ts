import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';
import { UpgradeCause } from '../UpgradeCause';
/**
 * A unit has just become another type: `(unit, from, cause)`, where `from` is its old type, `unit` is already the new
 *  one, and `cause` says why (`UpgradeCause`; `undefined` from a caller that gives none, as base-unit-upgrade 0.1's did).
 *  The same unit, so its id, its tile, its home and anything that refers to it stay valid.
 */
export declare class Upgraded extends Rule<
  [Unit, typeof Unit, (UpgradeCause | undefined)?],
  void
> {}
export default Upgraded;
