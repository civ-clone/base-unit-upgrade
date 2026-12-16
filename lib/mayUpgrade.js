"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mayUpgrade = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UpgradeAllowed_1 = require("./Rules/UpgradeAllowed");
/** Whether no `UpgradeAllowed` rule refuses `unit` becoming `Target`. With no such rules, it may. */
const mayUpgrade = (unit, Target, ruleRegistry = RuleRegistry_1.instance) => ruleRegistry
    .process(UpgradeAllowed_1.default, unit, Target)
    .every((allowed) => allowed !== false);
exports.mayUpgrade = mayUpgrade;
exports.default = exports.mayUpgrade;
//# sourceMappingURL=mayUpgrade.js.map