"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upgradedRules = exports.registerUpgradedEmit = exports.emitUpgraded = exports.loseImprovements = exports.UPGRADED_EMIT_RULE = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UnitImprovementRegistry_1 = require("@civ-clone/core-unit-improvement/UnitImprovementRegistry");
const UpgradeCause_1 = require("./UpgradeCause");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Low_1 = require("@civ-clone/core-rule/Priorities/Low");
const Upgraded_1 = require("./Rules/Upgraded");
const upgradePass_1 = require("./upgradePass");
/** The id `registerUpgradedEmit` gives the one rule that emits `unit:upgraded`, unless it's given another. */
exports.UPGRADED_EMIT_RULE = 'base-unit-upgrade:unit/upgraded/emit';
// The emit rules made here, by `registerUpgradedEmit` or `upgradedRules`, so the helper can tell whether a registry
//  has one, whatever its id, and the id the helper gave each registry's, so that a rule that has replaced it by that id
//  (`RuleRegistry#replace`) still counts as the emitter.
const emitters = new WeakSet(), emitterIds = new WeakMap();
/** An effect: takes the unit's unit improvements of any of `Improvements` away. */
const loseImprovements = (Improvements, unitImprovementRegistry) => (unit) => unitImprovementRegistry.unregister(...unitImprovementRegistry
    .getByUnit(unit)
    .filter((unitImprovement) => Improvements.some((Improvement) => unitImprovement instanceof Improvement)));
exports.loseImprovements = loseImprovements;
/**
 * An effect: emits `unit:upgraded` with the unit, its old type, its new type and, when there is one, the upgrade's
 *  cause. Within `upgradeUnit` it is sent once the `Upgraded` rules have all run, so a client hears of the unit as
 *  every rule left it, and once for each engine, however many of these effects ask (#3). Outside it, it is sent at
 *  once.
 */
const emitUpgraded = (engine) => (unit, from, cause) => {
    const to = unit.sourceClass();
    if (!(0, upgradePass_1.announce)(engine, unit, from, to, cause)) {
        (0, upgradePass_1.emitNow)(engine, unit, from, to, cause);
    }
};
exports.emitUpgraded = emitUpgraded;
/**
 * Registers the one `Upgraded` rule that emits `unit:upgraded`, as `id` (default `UPGRADED_EMIT_RULE`), so that a rule
 *  set and an add-on that both upgrade units can each ask for it and a unit is announced once. It registers none when
 *  `ruleRegistry` has an emitter now: one this registered, under any id; a rule that has replaced it by its id; one
 *  from `upgradedRules`; or any rule with the id `id`, which the registry would refuse as a duplicate and which is
 *  taken to be the set's own. A registry whose emitter was unregistered gets a new one. To silence it, replace it with
 *  a rule that keeps its id, or disable it: a replacement with no id or another id doesn't count (#5). A rule set passes an id of its own to keep its rules under its own prefix. It runs at `Low`
 *  priority. Returns whether it registered the rule.
 */
const registerUpgradedEmit = (ruleRegistry = RuleRegistry_1.instance, engine = Engine_1.instance, id = exports.UPGRADED_EMIT_RULE) => {
    const registeredId = emitterIds.get(ruleRegistry);
    if (ruleRegistry.getById(id) !== null ||
        (registeredId !== undefined &&
            ruleRegistry.getById(registeredId) !== null) ||
        ruleRegistry.entries().some((rule) => emitters.has(rule))) {
        return false;
    }
    const rule = new Upgraded_1.default(id, new Low_1.default(), new Effect_1.default((0, exports.emitUpgraded)(engine)));
    emitters.add(rule);
    emitterIds.set(ruleRegistry, id);
    ruleRegistry.register(rule);
    return true;
};
exports.registerUpgradedEmit = registerUpgradedEmit;
// An emit rule `upgradedRules` makes, known to `registerUpgradedEmit` as an emitter.
const emitter = (id, engine) => {
    const rule = new Upgraded_1.default(id, new Effect_1.default((0, exports.emitUpgraded)(engine)));
    emitters.add(rule);
    return rule;
};
/**
 * The `Upgraded` rules, in this order: lose `loses` (when there are any), then emit `unit:upgraded` (unless `emit` is
 *  `false`), for a client's notice. Ids are `<prefix>/lose-improvements` and `<prefix>/emit`.
 */
const upgradedRules = (prefix, { loses = [], cause, emit = true, engine = Engine_1.instance, unitImprovementRegistry = UnitImprovementRegistry_1.instance, } = {}) => [
    ...(loses.length > 0
        ? [
            new Upgraded_1.default(`${prefix}/lose-improvements`, ...(cause === undefined
                ? []
                : [
                    new Criterion_1.default((unit, from, upgradeCause) => (0, UpgradeCause_1.causeFilter)(cause)(upgradeCause)),
                ]), new Effect_1.default((0, exports.loseImprovements)(loses, unitImprovementRegistry))),
        ]
        : []),
    ...(emit ? [emitter(`${prefix}/emit`, engine)] : []),
];
exports.upgradedRules = upgradedRules;
exports.default = exports.upgradedRules;
//# sourceMappingURL=upgradedRules.js.map