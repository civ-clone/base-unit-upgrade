"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Upgraded = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * A unit has just become another type: `(unit, from, cause)`, where `from` is its old type, `unit` is already the new
 *  one, and `cause` says why (`UpgradeCause`; `undefined` from a caller that gives none, as base-unit-upgrade 0.1's did).
 *  The same unit, so its id, its tile, its home and anything that refers to it stay valid.
 */
class Upgraded extends Rule_1.default {
}
exports.Upgraded = Upgraded;
exports.default = Upgraded;
//# sourceMappingURL=Upgraded.js.map