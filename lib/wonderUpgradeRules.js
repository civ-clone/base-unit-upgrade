"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.wonderUpgradeRules = exports.capturedUpgradeRule = exports.builtUpgradeRule = exports.advanceUpgradeRule = exports.wonderUpgradeDescription = exports.upgradeWait = exports.wonderUpgrade = void 0;
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const RequirementRegistry_1 = require("@civ-clone/core-requirement/RequirementRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const hasWonder_1 = require("@civ-clone/base-wonder/lib/hasWonder");
const upgradeUnits_1 = require("./upgradeUnits");
const BulidingComplete_1 = require("@civ-clone/core-city-build/Rules/BulidingComplete");
const Captured_1 = require("@civ-clone/core-city/Rules/Captured");
const Complete_1 = require("@civ-clone/core-science/Rules/Complete");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Description_1 = require("@civ-clone/core-rule/Description");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const UpgradeCause_1 = require("./UpgradeCause");
/**
 * What a Wonder that upgrades units does for `player`: if they hold `WonderType` and it still works (base-wonder's
 *  `playerOwnsWonder`, which honours its expiry), every unit of theirs with a target is upgraded, one step each
 *  (`upgradeUnits`), with the cause `{ kind: 'wonder', Wonder: WonderType }`. Returns what was upgraded.
 */
const wonderUpgrade = (WonderType, { playerResearchRegistry = PlayerResearchRegistry_1.instance, requirementRegistry = RequirementRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, ...options }) => {
    const cause = (0, UpgradeCause_1.wonderCause)(WonderType);
    return (player) => (0, hasWonder_1.playerOwnsWonder)(player, WonderType, wonderRegistry, playerResearchRegistry, requirementRegistry)
        ? (0, upgradeUnits_1.default)(player, { ...options, cause })
        : [];
};
exports.wonderUpgrade = wonderUpgrade;
/** A new `UpgradeWait`. Players are one game's own, so one serves every game. */
const upgradeWait = () => {
    const waiting = new WeakSet();
    return {
        wait: (player) => {
            waiting.add(player);
        },
        arrived: (player) => waiting.delete(player),
    };
};
exports.upgradeWait = upgradeWait;
/** What a Wonder that upgrades units says it does, for the Civilopedia: `unit_upgrade` for its player. */
const wonderUpgradeDescription = (WonderType) => new Description_1.default({
    type: 'unit_upgrade',
    subject: WonderType,
    scope: 'player',
});
exports.wonderUpgradeDescription = wonderUpgradeDescription;
/**
 * A `Complete` rule: each time a player is given an advance, however they got it, `upgrade` runs for them, and again
 *  if their capture pass was waiting for this advance (`wait`). The advance is already theirs, so the one that expires
 *  the Wonder upgrades nothing (OpenCiv2 `civ_give_advance` calls `civ_leonardo_upgrade`).
 */
const advanceUpgradeRule = (id, upgrade, { wait, description } = {}) => new Complete_1.default(id, new Effect_1.default((playerResearch) => {
    const player = playerResearch.player();
    upgrade(player);
    // The advance taken from a captured city: the capture's own pass runs now (`capturedUpgradeRule`).
    if (wait === null || wait === void 0 ? void 0 : wait.arrived(player)) {
        upgrade(player);
    }
}), ...(description === undefined ? [] : [description]));
exports.advanceUpgradeRule = advanceUpgradeRule;
/**
 * A `BuildingComplete` rule: when a city completes `WonderType`, `upgrade` runs for its player (OpenCiv2
 *  `city_process_production_complete_improvement`).
 */
const builtUpgradeRule = (id, WonderType, upgrade) => new BulidingComplete_1.default(id, new Criterion_1.default((cityBuild, built) => built instanceof WonderType), new Effect_1.default((cityBuild) => {
    upgrade(cityBuild.city().player());
}));
exports.builtUpgradeRule = builtUpgradeRule;
/**
 * A `Captured` rule: when a city with a working `WonderType` changes hands, `upgrade` runs for the captor (OpenCiv2
 *  `city_capture_aftermath`), or waits for the advance they take from it (`waitFor`).
 */
const capturedUpgradeRule = (id, WonderType, upgrade, { playerResearchRegistry, requirementRegistry, wonderRegistry, waitFor, } = {}) => {
    const stealing = (city, captor, player, cause) => {
        var _a;
        return waitFor !== undefined &&
            ((_a = waitFor.ruleRegistry) !== null && _a !== void 0 ? _a : RuleRegistry_1.instance)
                .get(Captured_1.default)
                .some((rule) => rule.id() === waitFor.ruleId &&
                rule.validate(city, captor, player, cause));
    };
    return new Captured_1.default(id, (0, hasWonder_1.cityHasWonder)(WonderType, wonderRegistry, playerResearchRegistry, requirementRegistry), new Effect_1.default((city, captor, player, cause) => {
        if (stealing(city, captor, player, cause)) {
            waitFor.wait.wait(captor);
            return;
        }
        upgrade(captor);
    }));
};
exports.capturedUpgradeRule = capturedUpgradeRule;
/**
 * The rules of a Wonder that upgrades its holder's units, as Civilization II's Leonardo's Workshop does: after each
 *  advance they're given, when it's completed, and for the captor when its city is taken (`advanceUpgradeRule`,
 *  `builtUpgradeRule`, `capturedUpgradeRule`, sharing one `upgradeWait`). Each is returned on its own, so a rule set
 *  registers each where its order needs it.
 */
const wonderUpgradeRules = (WonderType, { ids, description = (0, exports.wonderUpgradeDescription)(WonderType), waitForRule, ...options }) => {
    const upgrade = (0, exports.wonderUpgrade)(WonderType, options), wait = (0, exports.upgradeWait)();
    return {
        advance: (0, exports.advanceUpgradeRule)(ids.advance, upgrade, { wait, description }),
        built: (0, exports.builtUpgradeRule)(ids.built, WonderType, upgrade),
        captured: (0, exports.capturedUpgradeRule)(ids.captured, WonderType, upgrade, {
            playerResearchRegistry: options.playerResearchRegistry,
            requirementRegistry: options.requirementRegistry,
            wonderRegistry: options.wonderRegistry,
            waitFor: waitForRule === undefined
                ? undefined
                : { ruleId: waitForRule, wait, ruleRegistry: options.ruleRegistry },
        }),
        upgrade,
    };
};
exports.wonderUpgradeRules = wonderUpgradeRules;
exports.default = exports.wonderUpgradeRules;
//# sourceMappingURL=wonderUpgradeRules.js.map