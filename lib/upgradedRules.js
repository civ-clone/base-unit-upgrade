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
//  has one, whatever its id; the registries the helper has seen an emitter in, so that one replaced later, by its id or
//  by an unnamed rule, still counts (#5); and the upgrades already announced, so that two emitters in one registry
//  announce an upgrade once (#3).
const emitters = new WeakSet(), hasEmitter = new WeakSet(), announced = new WeakSet();
/** An effect: takes the unit's unit improvements of any of `Improvements` away. */
const loseImprovements = (Improvements, unitImprovementRegistry) => (unit) => unitImprovementRegistry.unregister(...unitImprovementRegistry
    .getByUnit(unit)
    .filter((unitImprovement) => Improvements.some((Improvement) => unitImprovement instanceof Improvement)));
exports.loseImprovements = loseImprovements;
/**
 * An effect: emits `unit:upgraded` with the unit, its old type, its new type and, when there is one, the upgrade's
 *  cause. Within one `upgradeUnit`, only the first such effect to run emits, so a registry with more than one (a set's
 *  `upgradedRules` emit as well as `registerUpgradedEmit`'s) still announces each upgrade once.
 */
const emitUpgraded = (engine) => (unit, from, cause) => {
    const pass = (0, upgradePass_1.currentPass)();
    if (pass !== undefined) {
        if (announced.has(pass)) {
            return;
        }
        announced.add(pass);
    }
    if (cause === undefined) {
        engine.emit('unit:upgraded', unit, from, unit.sourceClass());
        return;
    }
    engine.emit('unit:upgraded', unit, from, unit.sourceClass(), cause);
};
exports.emitUpgraded = emitUpgraded;
/**
 * Registers the one `Upgraded` rule that emits `unit:upgraded`, as `id` (default `UPGRADED_EMIT_RULE`), so that a rule
 *  set and an add-on that both upgrade units can each ask for it and a unit is announced once. It doesn't register one
 *  when `ruleRegistry` has had one before: one this registered, under any id, even if it has since been replaced (by
 *  its id, or by a rule with none) or disabled; one from `upgradedRules`; or any rule with the id `id`, which the
 *  registry would refuse as a duplicate and which is taken to be the set's own. A rule set passes an id of its own to
 *  keep its rules under its own prefix. It runs at `Low` priority, after the `Upgraded` rules that change the unit (at
 *  the default priority), so a client hears of the unit as they leave it. Returns whether it registered the rule.
 */
const registerUpgradedEmit = (ruleRegistry = RuleRegistry_1.instance, engine = Engine_1.instance, id = exports.UPGRADED_EMIT_RULE) => {
    if (hasEmitter.has(ruleRegistry) ||
        ruleRegistry.getById(id) !== null ||
        ruleRegistry.entries().some((rule) => emitters.has(rule))) {
        hasEmitter.add(ruleRegistry);
        return false;
    }
    const rule = new Upgraded_1.default(id, new Low_1.default(), new Effect_1.default((0, exports.emitUpgraded)(engine)));
    emitters.add(rule);
    hasEmitter.add(ruleRegistry);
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