"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.replacedByTargets = exports.tableTargets = exports.upgradeTargetOf = void 0;
const upgradeTarget_1 = require("./upgradeTarget");
const Requirement_1 = require("@civ-clone/core-requirement/Requirement");
const RequirementRegistry_1 = require("@civ-clone/core-requirement/RequirementRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Advance_1 = require("@civ-clone/core-science/Advance");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const UpgradeTarget_1 = require("./Rules/UpgradeTarget");
const mayUpgrade_1 = require("./mayUpgrade");
/**
 * The type `unit` would become if it were upgraded now: the first answer of the `UpgradeTarget` rules, by priority,
 *  that isn't `null`. `null` when none answers, or when an `UpgradeAllowed` rule refuses that one (`mayUpgrade`).
 */
const upgradeTargetOf = (unit, ruleRegistry = RuleRegistry_1.instance) => {
    const Target = ruleRegistry
        .process(UpgradeTarget_1.default, unit)
        .find((Target) => typeof Target === 'function');
    return Target !== undefined && (0, mayUpgrade_1.mayUpgrade)(unit, Target, ruleRegistry)
        ? Target
        : null;
};
exports.upgradeTargetOf = upgradeTargetOf;
/** An `UpgradeTarget` rule that answers from a rule set's unit table, as `upgradeTarget` does. */
const tableTargets = (id, options) => new UpgradeTarget_1.default(id, new Effect_1.default((unit) => (0, upgradeTarget_1.upgradeTarget)(unit, options)));
exports.tableTargets = tableTargets;
const isAdvance = (target) => typeof target === 'function' &&
    (target === Advance_1.default || target.prototype instanceof Advance_1.default);
const isUnitType = (target) => typeof target === 'function' && target.prototype instanceof Unit_1.default;
/**
 * An `UpgradeTarget` rule that answers from a game's requirement entries: a unit whose type is obsolete for its player
 *  (an `obsoletedBy` entry met by the player's advances) becomes the first type its `replacedBy` entries name whose
 *  `requires` entries the player's advances meet, and which `accept` allows.
 *
 * Only advances are weighed. An `obsoletedBy` entry that needs anything else (a `Condition`, a Wonder) never counts as
 *  met, so the unit isn't taken to be obsolete by it. A `requires` target that isn't an advance (where the unit may be
 *  built, such as a coastal city) counts as met: it says where a unit is built, not what it may become.
 */
const replacedByTargets = (id, { hasAdvance, requirementRegistry = RequirementRegistry_1.instance, accept = () => true, }) => new UpgradeTarget_1.default(id, new Effect_1.default((unit) => {
    var _a;
    const player = unit.player(), Type = unit.sourceClass(), known = (target) => isAdvance(target) && hasAdvance(player, target);
    if (!requirementRegistry
        .for(Type, 'obsoletedBy')
        .some((entry) => (0, Requirement_1.met)(entry, known))) {
        return null;
    }
    return ((_a = requirementRegistry
        .for(Type, 'replacedBy')
        .flatMap((entry) => [...entry.targets])
        .filter(isUnitType)
        .find((Target) => requirementRegistry
        .for(Target, 'requires')
        .every((entry) => (0, Requirement_1.met)(entry, (target) => !isAdvance(target) || hasAdvance(player, target))) && accept(unit, Target))) !== null && _a !== void 0 ? _a : null);
}));
exports.replacedByTargets = replacedByTargets;
//# sourceMappingURL=upgradeTargets.js.map