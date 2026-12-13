import { Advance29, Advance35, Row3, Row6, Row7, options } from './table';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import Captured from '@civ-clone/core-city/Rules/Captured';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { Game } from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { UpgradeCause } from '../lib/UpgradeCause';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { expect } from 'chai';
import { registerUpgradedEmit } from '../lib/upgradedRules';
import wonderUpgradeRules from '../lib/wonderUpgradeRules';

class Workshop extends Wonder {}

const STEAL = 'test:city/captured/steal-advance';

describe('wonderUpgradeRules', (): void => {
  const setUp = (waitForRule?: string) => {
    const game = new Game(),
      players = [0, 1].map((): Player => {
        const player = new Player(game.rules);

        game.playerResearch.register(
          new PlayerResearch(player, game.advances, game.rules)
        );

        return player;
      }),
      research = (player: Player) => game.playerResearch.getByPlayer(player),
      // The table's `hasAdvance` reads the test's own `known`: here, the game's research.
      hasAdvance = (player: Player, Advance: Function): boolean =>
        research(player).completed(Advance as any),
      owner = { current: players[0] },
      city = Object.assign(Object.create(City.prototype), {
        destroyed: () => false,
        player: () => owner.current,
      }) as City,
      events: unknown[][] = [],
      rules = wonderUpgradeRules(Workshop, {
        ...options,
        hasAdvance,
        upgradeAdvances: [],
        ids: {
          advance: 'test:player/research-complete/workshop',
          built: 'test:city/building-complete/workshop',
          captured: 'test:city/captured/workshop',
        },
        waitForRule,
        playerResearchRegistry: game.playerResearch,
        requirementRegistry: game.requirements,
        ruleRegistry: game.rules,
        unitRegistry: game.units,
        wonderRegistry: game.wonders,
      }),
      unit = (Type: typeof Unit, player: Player): Unit => {
        const created = new Type(null, player, {} as Tile, game.rules);

        game.units.register(created);

        return created;
      },
      complete = (): void => {
        const wonder = Object.assign(Object.create(Workshop.prototype), {
          city: () => city,
        }) as Workshop;

        game.wonders.register(wonder);
        game.rules.process(
          BuildingComplete,
          { city: () => city } as unknown as CityBuild,
          wonder
        );
      },
      capture = (captor: Player): void => {
        const previous = owner.current;

        owner.current = captor;
        game.rules.process(Captured, city, captor, previous, null);
      };

    game.rules.register(rules.advance, rules.built, rules.captured);
    registerUpgradedEmit(game.rules, game.engine);
    game.engine.on('unit:upgraded', (...args: unknown[]) => events.push(args));

    return { capture, complete, events, game, players, research, rules, unit };
  };

  it('should have the ids given, and say what the advance rule does', (): void => {
    const { rules } = setUp();

    expect(rules.advance.id()).to.equal(
      'test:player/research-complete/workshop'
    );
    expect(rules.built.id()).to.equal('test:city/building-complete/workshop');
    expect(rules.captured.id()).to.equal('test:city/captured/workshop');
    expect(rules.advance.descriptions()).to.deep.equal([
      { type: 'unit_upgrade', subject: Workshop, scope: 'player' },
    ]);
  });

  it('should upgrade its holder’s units when completed and on each advance, with the Wonder as the cause', (): void => {
    const { complete, events, players, research, unit } = setUp(),
      ours = unit(Row3, players[0]),
      theirs = unit(Row3, players[1]),
      cause: UpgradeCause = { kind: 'wonder', Wonder: Workshop };

    research(players[0]).addAdvance(Advance29);
    research(players[1]).addAdvance(Advance29);

    // Not held yet.
    expect(ours).to.be.instanceOf(Row3);

    complete();

    expect(ours).to.be.instanceOf(Row6);

    research(players[0]).addAdvance(Advance35);

    expect(ours).to.be.instanceOf(Row7);
    expect(theirs).to.be.instanceOf(Row3);
    expect(events).to.deep.equal([
      [ours, Row3, Row6, cause],
      [ours, Row6, Row7, cause],
    ]);
  });

  it('should upgrade the captor’s units when its city is taken', (): void => {
    const { capture, complete, players, research, unit } = setUp(),
      captors = unit(Row3, players[1]);

    complete();
    research(players[1]).addAdvance(Advance29);

    expect(captors).to.be.instanceOf(Row3);

    capture(players[1]);

    expect(captors).to.be.instanceOf(Row6);
  });

  it('should wait for the advance the captor takes, then run the capture pass, so a unit goes two steps', async (): Promise<void> => {
    const { capture, complete, game, players, research, unit } = setUp(STEAL),
      captors = unit(Row3, players[1]);

    let taken: Promise<void> = Promise.resolve();

    game.rules.register(
      new Captured(
        STEAL,
        new Criterion(
          (city: City, captor: Player): boolean =>
            !research(captor).completed(Advance35)
        ),
        new Effect((city: City, captor: Player): void => {
          taken = Promise.resolve().then(() =>
            research(captor).addAdvance(Advance35)
          );
        })
      )
    );

    complete();
    research(players[1]).addAdvance(Advance29);
    capture(players[1]);

    expect(captors).to.be.instanceOf(Row3);

    await taken;

    expect(captors).to.be.instanceOf(Row7);
  });
});
