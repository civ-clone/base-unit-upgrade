"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpgradeTarget = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
/**
 * The type `unit` would become if it were upgraded now, or `null` for none. Asked by whatever upgrades a unit or says
 *  what it upgrades to; the first answer that isn't `null`, by priority, wins (`upgradeTargetOf`).
 */
class UpgradeTarget extends Rule_1.default {
}
exports.UpgradeTarget = UpgradeTarget;
exports.default = UpgradeTarget;
//# sourceMappingURL=UpgradeTarget.js.map