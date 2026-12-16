"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpgradeAllowed = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * Whether `unit` may become `Target` as things stand, such as whether its player has what one needs. Asked of what the
 *  `UpgradeTarget` rules, or a unit table, answer, whatever upgrades the unit: one `false` stops it (`mayUpgrade`).
 */
class UpgradeAllowed extends Rule_1.default {
}
exports.UpgradeAllowed = UpgradeAllowed;
exports.default = UpgradeAllowed;
//# sourceMappingURL=UpgradeAllowed.js.map