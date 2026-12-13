import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import {
  cityHasWonder,
  playerOwnsWonder,
} from '@civ-clone/base-wonder/lib/hasWonder';
import upgradeUnits, { Upgrade, UpgradeUnitsOptions } from './upgradeUnits';
import { BuildableInstance } from '@civ-clone/core-city-build/Buildable';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import Complete from '@civ-clone/core-science/Rules/Complete';
import Criterion from '@civ-clone/core-rule/Criterion';
import Description from '@civ-clone/core-rule/Description';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { wonderCause } from './UpgradeCause';

/** The registries that say whether a Wonder is held and still working (base-wonder's `playerOwnsWonder`). */
export interface WonderRegistries {
  playerResearchRegistry?: PlayerResearchRegistry;
  requirementRegistry?: RequirementRegistry;
  wonderRegistry?: WonderRegistry;
}

export type WonderUpgradeOptions = Omit<UpgradeUnitsOptions, 'cause'> &
  WonderRegistries;

/**
 * What a Wonder that upgrades units does for `player`: if they hold `WonderType` and it still works (base-wonder's
 *  `playerOwnsWonder`, which honours its expiry), every unit of theirs with a target is upgraded, one step each
 *  (`upgradeUnits`), with the cause `{ kind: 'wonder', Wonder: WonderType }`. Returns what was upgraded.
 */
export const wonderUpgrade = (
  WonderType: typeof Wonder,
  {
    playerResearchRegistry = playerResearchRegistryInstance,
    requirementRegistry = requirementRegistryInstance,
    wonderRegistry = wonderRegistryInstance,
    ...options
  }: WonderUpgradeOptions
): ((player: Player) => Upgrade[]) => {
  const cause = wonderCause(WonderType);

  return (player: Player): Upgrade[] =>
    playerOwnsWonder(
      player,
      WonderType,
      wonderRegistry,
      playerResearchRegistry,
      requirementRegistry
    )
      ? upgradeUnits(player, { ...options, cause })
      : [];
};

/**
 * A captor whose capture pass waits for the advance they take from the city (`capturedUpgradeRule`'s `waitFor`). The
 *  advance rule and the capture rule of one Wonder share one. It isn't saved: a game saved while a captor chooses loses
 *  the pass.
 */
export interface UpgradeWait {
  /** The capture pass for `player` runs after the next advance they're given. */
  wait(player: Player): void;
  /** Whether `player`'s capture pass was waiting; it no longer waits. */
  arrived(player: Player): boolean;
}

/** A new `UpgradeWait`. Players are one game's own, so one serves every game. */
export const upgradeWait = (): UpgradeWait => {
  const waiting = new WeakSet<Player>();

  return {
    wait: (player: Player): void => {
      waiting.add(player);
    },
    arrived: (player: Player): boolean => waiting.delete(player),
  };
};

/** What a Wonder that upgrades units says it does, for the Civilopedia: `unit_upgrade` for its player. */
export const wonderUpgradeDescription = (WonderType: typeof Wonder) =>
  new Description({
    type: 'unit_upgrade',
    subject: WonderType,
    scope: 'player',
  });

/**
 * A `Complete` rule: each time a player is given an advance, however they got it, `upgrade` runs for them, and again
 *  if their capture pass was waiting for this advance (`wait`). The advance is already theirs, so the one that expires
 *  the Wonder upgrades nothing (OpenCiv2 `civ_give_advance` calls `civ_leonardo_upgrade`).
 */
export const advanceUpgradeRule = (
  id: string,
  upgrade: (player: Player) => Upgrade[],
  { wait, description }: { wait?: UpgradeWait; description?: Description } = {}
): Complete =>
  new Complete(
    id,
    new Effect((playerResearch: PlayerResearch): void => {
      const player = playerResearch.player();

      upgrade(player);

      // The advance taken from a captured city: the capture's own pass runs now (`capturedUpgradeRule`).
      if (wait?.arrived(player)) {
        upgrade(player);
      }
    }),
    ...(description === undefined ? [] : [description])
  );

/**
 * A `BuildingComplete` rule: when a city completes `WonderType`, `upgrade` runs for its player (OpenCiv2
 *  `city_process_production_complete_improvement`).
 */
export const builtUpgradeRule = (
  id: string,
  WonderType: typeof Wonder,
  upgrade: (player: Player) => Upgrade[]
): BuildingComplete =>
  new BuildingComplete(
    id,
    new Criterion(
      (cityBuild: CityBuild, built: BuildableInstance): boolean =>
        built instanceof WonderType
    ),
    new Effect((cityBuild: CityBuild): void => {
      upgrade(cityBuild.city().player());
    })
  );

export interface CapturedUpgradeOptions extends WonderRegistries {
  /**
   * A `Captured` rule that gives the captor an advance later (one their client chooses): while it applies to a capture,
   *  the capture pass waits in `wait` and runs straight after that advance's own pass, so a unit can go two steps, as
   *  in the original (OpenCiv2 `city_capture_aftermath` steals, then upgrades).
   */
  waitFor?: { ruleId: string; wait: UpgradeWait; ruleRegistry?: RuleRegistry };
}

/**
 * A `Captured` rule: when a city with a working `WonderType` changes hands, `upgrade` runs for the captor (OpenCiv2
 *  `city_capture_aftermath`), or waits for the advance they take from it (`waitFor`).
 */
export const capturedUpgradeRule = (
  id: string,
  WonderType: typeof Wonder,
  upgrade: (player: Player) => Upgrade[],
  {
    playerResearchRegistry,
    requirementRegistry,
    wonderRegistry,
    waitFor,
  }: CapturedUpgradeOptions = {}
): Captured => {
  const stealing = (
    city: City,
    captor: Player,
    player: Player,
    cause: unknown
  ): boolean =>
    waitFor !== undefined &&
    (waitFor.ruleRegistry ?? ruleRegistryInstance)
      .get(Captured)
      .some(
        (rule: Captured): boolean =>
          rule.id() === waitFor.ruleId &&
          rule.validate(city, captor, player, cause)
      );

  return new Captured(
    id,
    cityHasWonder(
      WonderType,
      wonderRegistry,
      playerResearchRegistry,
      requirementRegistry
    ),
    new Effect(
      (city: City, captor: Player, player: Player, cause: unknown): void => {
        if (stealing(city, captor, player, cause)) {
          waitFor!.wait.wait(captor);

          return;
        }

        upgrade(captor);
      }
    )
  );
};

export interface WonderUpgradeRulesOptions extends WonderUpgradeOptions {
  /** The three rules' ids. */
  ids: { advance: string; built: string; captured: string };
  /** What the advance rule says it does. Default: `wonderUpgradeDescription(WonderType)`. */
  description?: Description;
  /** A `Captured` rule whose advance the capture pass waits for (`CapturedUpgradeOptions['waitFor']`). */
  waitForRule?: string;
}

export interface WonderUpgradeRules {
  advance: Complete;
  built: BuildingComplete;
  captured: Captured;
  /** What the three run: `wonderUpgrade`. */
  upgrade: (player: Player) => Upgrade[];
}

/**
 * The rules of a Wonder that upgrades its holder's units, as Civilization II's Leonardo's Workshop does: after each
 *  advance they're given, when it's completed, and for the captor when its city is taken (`advanceUpgradeRule`,
 *  `builtUpgradeRule`, `capturedUpgradeRule`, sharing one `upgradeWait`). Each is returned on its own, so a rule set
 *  registers each where its order needs it.
 */
export const wonderUpgradeRules = (
  WonderType: typeof Wonder,
  {
    ids,
    description = wonderUpgradeDescription(WonderType),
    waitForRule,
    ...options
  }: WonderUpgradeRulesOptions
): WonderUpgradeRules => {
  const upgrade = wonderUpgrade(WonderType, options),
    wait = upgradeWait();

  return {
    advance: advanceUpgradeRule(ids.advance, upgrade, { wait, description }),
    built: builtUpgradeRule(ids.built, WonderType, upgrade),
    captured: capturedUpgradeRule(ids.captured, WonderType, upgrade, {
      playerResearchRegistry: options.playerResearchRegistry,
      requirementRegistry: options.requirementRegistry,
      wonderRegistry: options.wonderRegistry,
      waitFor:
        waitForRule === undefined
          ? undefined
          : { ruleId: waitForRule, wait, ruleRegistry: options.ruleRegistry },
    }),
    upgrade,
  };
};

export default wonderUpgradeRules;
