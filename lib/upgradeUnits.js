"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upgradeUnits = exports.upgradeUnit = exports.changeType = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const upgradeTarget_1 = require("./upgradeTarget");
const Upgraded_1 = require("./Rules/Upgraded");
const upgradePass_1 = require("./upgradePass");
const mayUpgrade_1 = require("./mayUpgrade");
const TransportRegistry_1 = require("@civ-clone/core-unit-transport/TransportRegistry");
const Transport_1 = require("@civ-clone/core-unit-transport/Transport");
// The mixin's two collaborators, which its field initialisers set when a unit is constructed.
const transportFields = ['_transportRegistry', '_transportRuleRegistry'];
/**
 * Makes `unit` a `Type`, in place, as the original rewrites a unit's type byte and nothing else (OpenCiv2
 *  `civ_leonardo_upgrade`: `units[unit].type = unit_type3`). It stays the same object, as a transferred unit does
 *  (`Unit#transfer`), so its id, tile, home city, damage, orders, busy state, unit improvements, cargo and pending
 *  effects all stay with it, and so does everything that refers to it. Its saved class is read from it each time, so a
 *  save follows. A client doesn't learn of the change by itself: it must handle `unit:upgraded` (`upgradedRules`).
 *
 * The original keeps the moves *spent* this turn, not the moves left, so the unit has its new type's movement less
 *  what it has already spent (never less than 0). Damage is kept as it is, in hit points lost.
 *
 * No constructor runs, so no field initialiser of `Type`'s does either. The one kind a unit type has today is
 *  core-unit-transport's `Transport(Base)` mixin: a unit that becomes a transport gets the registries the mixin's
 *  fields would have had (`registries`, or the same defaults), and one that stops being a transport loses them, as they
 *  would otherwise be saved (they're transient only on a transport class). A unit type that declares any other instance
 *  field would be left without it: such a type needs handling here before units can be upgraded to it.
 *
 * Nothing else changes here: what an upgrade takes away (veteran status, in the original) is up to the `Upgraded`
 *  rules (`upgradedRules`).
 */
const changeType = (unit, Type, { transportRegistry = TransportRegistry_1.instance, transportRuleRegistry = RuleRegistry_1.instance, } = {}) => {
    const spent = unit.movement().value() - unit.moves().value();
    Object.setPrototypeOf(unit, Type.prototype);
    const fields = unit;
    if ((0, Transport_1.isTransport)(unit)) {
        if (!('_transportRegistry' in fields)) {
            fields._transportRegistry = transportRegistry;
        }
        if (!('_transportRuleRegistry' in fields)) {
            fields._transportRuleRegistry = transportRuleRegistry;
        }
    }
    else {
        transportFields.forEach((field) => {
            delete fields[field];
        });
    }
    unit.moves().set(Math.max(0, unit.movement().value() - spent));
};
exports.changeType = changeType;
/**
 * Upgrades one unit to `Target`: it becomes a `Target` (`changeType`), then the `Upgraded` rules run for it with its old
 *  type and `cause`. Returns `[unit, from, to]`. Whether it may, and what it costs, is the caller's business.
 */
const upgradeUnit = (unit, Target, cause, { ruleRegistry = RuleRegistry_1.instance, transportRegistry, transportRuleRegistry, } = {}) => {
    const From = unit.sourceClass();
    (0, exports.changeType)(unit, Target, { transportRegistry, transportRuleRegistry });
    (0, upgradePass_1.inPass)(() => ruleRegistry.process(Upgraded_1.default, unit, From, cause));
    return [unit, From, Target];
};
exports.upgradeUnit = upgradeUnit;
/**
 * Upgrades every unit of `player`'s that has a target (`upgradeTarget`) it may become (`mayUpgrade`), one step each, all at once, in the order
 *  `unitRegistry` holds them (OpenCiv2 `civ_leonardo_upgrade` walks the whole unit table). Each unit is upgraded with
 *  `upgradeUnit`, so the `Upgraded` rules run for it with `cause`. Returns what was upgraded, in order.
 *
 * When to call it is the rule set's business: the original calls it for the holder of a wonder after each advance it
 *  discovers, when the wonder is completed, and for the new owner when the wonder's city is captured
 *  (`wonderUpgradeRules`).
 */
const upgradeUnits = (player, { ruleRegistry = RuleRegistry_1.instance, unitRegistry = UnitRegistry_1.instance, transportRegistry, transportRuleRegistry, cause, ...options }) => unitRegistry
    .getByPlayer(player)
    // A copy: a rule may change the registry.
    .slice()
    .flatMap((unit) => {
    const Target = (0, upgradeTarget_1.upgradeTarget)(unit, options);
    if (Target === null || !(0, mayUpgrade_1.mayUpgrade)(unit, Target, ruleRegistry)) {
        return [];
    }
    return [
        (0, exports.upgradeUnit)(unit, Target, cause, {
            ruleRegistry,
            transportRegistry,
            transportRuleRegistry,
        }),
    ];
});
exports.upgradeUnits = upgradeUnits;
exports.default = exports.upgradeUnits;
//# sourceMappingURL=upgradeUnits.js.map