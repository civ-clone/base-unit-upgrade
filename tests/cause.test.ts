import { Advance29, Row3, Row6, Row7, known, options } from './table';
import {
  UPGRADED_EMIT_RULE,
  registerUpgradedEmit,
  upgradedRules,
} from '../lib/upgradedRules';
import { UpgradeCause, matchesCause, wonderCause } from '../lib/UpgradeCause';
import upgradeUnits, { upgradeUnit } from '../lib/upgradeUnits';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import UnitImprovement from '@civ-clone/core-unit-improvement/UnitImprovement';
import UnitImprovementRegistry from '@civ-clone/core-unit-improvement/UnitImprovementRegistry';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import Upgraded from '../lib/Rules/Upgraded';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { expect } from 'chai';

class Veteran extends UnitImprovement {}
class Workshop extends Wonder {}
class OtherWonder extends Wonder {}

const setUp = () => {
  const ruleRegistry = new RuleRegistry(),
    unitRegistry = new UnitRegistry(),
    unitImprovementRegistry = new UnitImprovementRegistry(),
    engine = new Engine(),
    player = new Player(ruleRegistry),
    events: unknown[][] = [],
    unitOf = (Type: typeof Unit): Unit => {
      const unit = new Type(null, player, {} as Tile, ruleRegistry);

      unitRegistry.register(unit);

      return unit;
    },
    isVeteran = (unit: Unit): boolean =>
      unitImprovementRegistry
        .getByUnit(unit)
        .some((improvement) => improvement instanceof Veteran);

  engine.on('unit:upgraded', (...args: unknown[]) => events.push(args));

  return {
    engine,
    events,
    isVeteran,
    player,
    ruleRegistry,
    unitImprovementRegistry,
    unitOf,
    unitRegistry,
  };
};

describe('the cause of an upgrade', (): void => {
  it('should match a pattern by kind and by what the pattern gives', (): void => {
    const cause = wonderCause(Workshop);

    expect(cause).to.deep.equal({ kind: 'wonder', Wonder: Workshop });
    expect(matchesCause({ kind: 'wonder' }, cause)).to.true;
    expect(matchesCause({ kind: 'wonder', Wonder: Workshop }, cause)).to.true;
    expect(matchesCause({ kind: 'wonder', Wonder: OtherWonder }, cause)).to
      .false;
    expect(matchesCause({ kind: 'paid' }, cause)).to.false;
    expect(matchesCause({ kind: 'paid' }, { kind: 'paid', cost: 40 })).to.true;
    expect(matchesCause({ kind: 'paid' }, undefined)).to.false;
  });

  it('should give the `Upgraded` rules the cause, from `upgradeUnits` and `upgradeUnit`', (): void => {
    const { player, ruleRegistry, unitOf, unitRegistry } = setUp(),
      seen: [typeof Unit, UpgradeCause | undefined][] = [],
      cause = wonderCause(Workshop),
      paid: UpgradeCause = { kind: 'paid', cost: 30 };

    ruleRegistry.register(
      new Upgraded(
        new Effect(
          (
            unit: Unit,
            from: typeof Unit,
            upgradeCause?: UpgradeCause
          ): void => {
            seen.push([from, upgradeCause]);
          }
        )
      )
    );

    const first = unitOf(Row3);

    known.set(player, new Set([Advance29]));
    upgradeUnits(player, { ...options, ruleRegistry, unitRegistry, cause });

    const second = unitOf(Row3);

    expect(upgradeUnit(second, Row7, paid, { ruleRegistry })).to.deep.equal([
      second,
      Row3,
      Row7,
    ]);
    expect(first).to.be.instanceOf(Row6);
    expect(second).to.be.instanceOf(Row7);
    expect(seen).to.deep.equal([
      [Row3, cause],
      [Row3, paid],
    ]);
  });

  it('should take away `loses` only for upgrades of the cause given', (): void => {
    const { engine, isVeteran, ruleRegistry, unitImprovementRegistry, unitOf } =
        setUp(),
      units = [unitOf(Row3), unitOf(Row3), unitOf(Row3), unitOf(Row3)];

    units.forEach((unit: Unit): void =>
      unitImprovementRegistry.register(new Veteran(unit))
    );

    ruleRegistry.register(
      ...upgradedRules('test:unit/upgraded', {
        loses: [Veteran],
        cause: { kind: 'wonder', Wonder: Workshop },
        engine,
        unitImprovementRegistry,
      })
    );

    upgradeUnit(units[0], Row6, wonderCause(Workshop), { ruleRegistry });
    upgradeUnit(units[1], Row6, wonderCause(OtherWonder), { ruleRegistry });
    upgradeUnit(units[2], Row6, { kind: 'paid', cost: 10 }, { ruleRegistry });
    upgradeUnit(units[3], Row6, undefined, { ruleRegistry });

    expect(units.map(isVeteran)).to.deep.equal([false, true, true, true]);
  });

  it('should take away `loses` for every cause, and none, when no cause is given', (): void => {
    const { engine, isVeteran, ruleRegistry, unitImprovementRegistry, unitOf } =
        setUp(),
      units = [unitOf(Row3), unitOf(Row3)];

    units.forEach((unit: Unit): void =>
      unitImprovementRegistry.register(new Veteran(unit))
    );
    ruleRegistry.register(
      ...upgradedRules('test:unit/upgraded', {
        loses: [Veteran],
        engine,
        unitImprovementRegistry,
      })
    );

    upgradeUnit(units[0], Row6, { kind: 'paid', cost: 10 }, { ruleRegistry });
    upgradeUnit(units[1], Row6, undefined, { ruleRegistry });

    expect(units.map(isVeteran)).to.deep.equal([false, false]);
  });

  it('should leave out its own emit rule when asked', (): void => {
    expect(
      upgradedRules('test:x', { loses: [Veteran], emit: false }).map((rule) =>
        rule.id()
      )
    ).to.deep.equal(['test:x/lose-improvements']);
    expect(upgradedRules('test:x', { emit: false })).to.deep.equal([]);
  });
});

describe('registerUpgradedEmit', (): void => {
  it('should register one rule however often it is asked, and emit the cause', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      unit = unitOf(Row3),
      other = unitOf(Row3),
      cause = wonderCause(Workshop);

    expect(registerUpgradedEmit(ruleRegistry, engine)).to.true;
    expect(registerUpgradedEmit(ruleRegistry, engine)).to.false;
    expect(registerUpgradedEmit(ruleRegistry, engine, 'test:other')).to.false;
    expect(
      ruleRegistry.get(Upgraded).map((rule: Upgraded) => rule.id())
    ).to.deep.equal([UPGRADED_EMIT_RULE]);

    // The first to ask names it.
    const named = new RuleRegistry();

    expect(registerUpgradedEmit(named, engine, 'test:unit/upgraded/emit')).to
      .true;
    expect(registerUpgradedEmit(named, engine)).to.false;
    expect(
      named.get(Upgraded).map((rule: Upgraded) => rule.id())
    ).to.deep.equal(['test:unit/upgraded/emit']);

    upgradeUnit(unit, Row6, cause, { ruleRegistry });
    upgradeUnit(other, Row6, undefined, { ruleRegistry });

    // A caller that gives no cause gets the event as base-unit-upgrade 0.1 emitted it.
    expect(events).to.deep.equal([
      [unit, Row3, Row6, cause],
      [other, Row3, Row6],
    ]);

    // A rule set that replaces it by its id has replaced the emitter: asking again adds none.
    ruleRegistry.replace(
      UPGRADED_EMIT_RULE,
      new Upgraded(UPGRADED_EMIT_RULE, new Effect((): void => {}))
    );
    expect(registerUpgradedEmit(ruleRegistry, engine)).to.false;
    expect(ruleRegistry.get(Upgraded).length).to.equal(1);
  });

  it('should emit after the rules that change the unit, whichever was registered first', (): void => {
    const {
        engine,
        events,
        isVeteran,
        ruleRegistry,
        unitImprovementRegistry,
        unitOf,
      } = setUp(),
      unit = unitOf(Row3),
      told: boolean[] = [];

    unitImprovementRegistry.register(new Veteran(unit));
    engine.on('unit:upgraded', (upgraded: Unit): void => {
      told.push(isVeteran(upgraded));
    });

    registerUpgradedEmit(ruleRegistry, engine);
    ruleRegistry.register(
      ...upgradedRules('test:unit/upgraded', {
        loses: [Veteran],
        emit: false,
        unitImprovementRegistry,
      })
    );

    upgradeUnit(unit, Row6, wonderCause(Workshop), { ruleRegistry });

    expect(events.length).to.equal(1);
    expect(told).to.deep.equal([false]);
  });

  it('should count an emit rule from `upgradedRules` as the emitter, and announce an upgrade once either way (#3)', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      first = unitOf(Row3),
      second = unitOf(Row3);

    // A set using 0.1's default, then an add-on asking for the emitter: no second rule.
    ruleRegistry.register(...upgradedRules('test:set', { engine }));
    expect(registerUpgradedEmit(ruleRegistry, engine)).to.false;
    expect(
      ruleRegistry.get(Upgraded).map((rule: Upgraded) => rule.id())
    ).to.deep.equal(['test:set/emit']);

    upgradeUnit(first, Row6, undefined, { ruleRegistry });

    // The other way round: the add-on first, then the set's default. Both rules are there, and one event goes.
    const addOnFirst = new RuleRegistry();

    expect(registerUpgradedEmit(addOnFirst, engine)).to.true;
    addOnFirst.register(...upgradedRules('test:set', { engine }));
    expect(addOnFirst.get(Upgraded).length).to.equal(2);

    upgradeUnit(second, Row6, wonderCause(Workshop), {
      ruleRegistry: addOnFirst,
    });

    expect(events).to.deep.equal([
      [first, Row3, Row6],
      [second, Row3, Row6, wonderCause(Workshop)],
    ]);
  });

  it('should announce a unit upgraded twice in a row twice, and one upgraded inside another', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      unit = unitOf(Row3),
      inner = unitOf(Row3);

    registerUpgradedEmit(ruleRegistry, engine);
    ruleRegistry.register(...upgradedRules('test:set', { engine }));
    // An `Upgraded` rule that upgrades another unit while the first's rules run.
    ruleRegistry.register(
      new Upgraded(
        'test:chain',
        new Effect((upgraded: Unit): void => {
          if (upgraded === unit && inner.sourceClass() === Row3) {
            upgradeUnit(inner, Row6, undefined, { ruleRegistry });
          }
        })
      )
    );

    upgradeUnit(unit, Row6, undefined, { ruleRegistry });
    upgradeUnit(unit, Row7, undefined, { ruleRegistry });

    // Each `upgradeUnit` announces its unit when its own rules are done: the inner one finishes first.
    expect(
      events.map(([upgraded, ...types]) => [upgraded === unit, ...types])
    ).to.deep.equal([
      [false, Row3, Row6],
      [true, Row3, Row6],
      [true, Row6, Row7],
    ]);
  });

  it("should leave a rule set's own rule with the id alone, rather than fail as a duplicate (#4)", (): void => {
    const { engine, ruleRegistry } = setUp(),
      own = new Upgraded(UPGRADED_EMIT_RULE, new Effect((): void => {}));

    ruleRegistry.register(own);

    expect(registerUpgradedEmit(ruleRegistry, engine)).to.false;
    expect(ruleRegistry.get(Upgraded)).to.deep.equal([own]);
  });

  it('should register a new emitter once the old one is unregistered, and none while one replaced by its id is there', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      unit = unitOf(Row3);

    expect(registerUpgradedEmit(ruleRegistry, engine)).to.true;

    const [emitter] = ruleRegistry.get(Upgraded);

    // A set that drops its rules and asks again isn't left silent.
    ruleRegistry.unregister(emitter);
    expect(registerUpgradedEmit(ruleRegistry, engine, 'test:other')).to.true;
    expect(
      ruleRegistry.get(Upgraded).map((rule: Upgraded) => rule.id())
    ).to.deep.equal(['test:other']);

    // One replaced by the id it was given still counts, whichever id the next caller asks for.
    ruleRegistry.replace(
      'test:other',
      new Upgraded('test:other', new Effect((): void => {}))
    );
    expect(registerUpgradedEmit(ruleRegistry, engine)).to.false;
    expect(ruleRegistry.get(Upgraded).length).to.equal(1);

    upgradeUnit(unit, Row6, undefined, { ruleRegistry });

    expect(events).to.deep.equal([]);
  });

  it('should announce a unit after every `Upgraded` rule has run, whatever their priorities', (): void => {
    const { engine, isVeteran, ruleRegistry, unitImprovementRegistry, unitOf } =
        setUp(),
      unit = unitOf(Row3),
      told: boolean[] = [];

    unitImprovementRegistry.register(new Veteran(unit));
    engine.on('unit:upgraded', (upgraded: Unit): void => {
      told.push(isVeteran(upgraded));
    });

    // The set's emit rule at the default priority, ahead of a rule at `Low` that takes veteran status away.
    ruleRegistry.register(
      ...upgradedRules('test:set', { engine }),
      new Upgraded(
        'test:late',
        new Low(),
        new Effect((upgraded: Unit): void =>
          unitImprovementRegistry.unregister(
            ...unitImprovementRegistry.getByUnit(upgraded)
          )
        )
      )
    );

    upgradeUnit(unit, Row6, undefined, { ruleRegistry });

    expect(told).to.deep.equal([false]);
  });

  it('should announce each unit whose `Upgraded` rules run inside another upgrade, directly or through `upgradeUnit`', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      unit = unitOf(Row3),
      inner = unitOf(Row3);

    registerUpgradedEmit(ruleRegistry, engine);
    // A rule that runs the `Upgraded` rules for another unit directly, while the first's run.
    ruleRegistry.register(
      new Upgraded(
        'test:direct',
        new Effect((upgraded: Unit): void => {
          if (upgraded === unit) {
            ruleRegistry.process(Upgraded, inner, Row3, undefined);
          }
        })
      )
    );

    upgradeUnit(unit, Row6, undefined, { ruleRegistry });

    expect(
      events.map(([upgraded, ...types]) => [upgraded === unit, ...types])
    ).to.deep.equal([
      [false, Row3, Row3],
      [true, Row3, Row6],
    ]);
  });

  it('should tell every engine with an emitter, once each', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      other = new Engine(),
      heard: unknown[][] = [],
      unit = unitOf(Row3);

    other.on('unit:upgraded', (...args: unknown[]) => heard.push(args));
    ruleRegistry.register(
      ...upgradedRules('test:set', { engine }),
      ...upgradedRules('test:mirror', { engine: other })
    );
    registerUpgradedEmit(ruleRegistry, engine);

    upgradeUnit(unit, Row6, undefined, { ruleRegistry });

    expect(events).to.deep.equal([[unit, Row3, Row6]]);
    expect(heard).to.deep.equal([[unit, Row3, Row6]]);
  });

  it("should announce as Civ2's Leonardo's Workshop has: one event per unit, in registry order, after veteran status goes", (): void => {
    const {
        engine,
        events,
        isVeteran,
        player,
        ruleRegistry,
        unitImprovementRegistry,
        unitOf,
        unitRegistry,
      } = setUp(),
      units = [unitOf(Row3), unitOf(Row3), unitOf(Row3)],
      told: boolean[] = [],
      cause = wonderCause(Workshop);

    unitImprovementRegistry.register(
      new Veteran(units[0]),
      new Veteran(units[2])
    );
    engine.on('unit:upgraded', (upgraded: Unit): void => {
      told.push(isVeteran(upgraded));
    });

    // civ2-wonder's registration: its own lose-improvements for the Wonder only, and the shared emitter.
    ruleRegistry.register(
      ...upgradedRules('civ2-wonder:unit/upgraded', {
        loses: [Veteran],
        cause: { kind: 'wonder', Wonder: Workshop },
        emit: false,
        unitImprovementRegistry,
      })
    );
    registerUpgradedEmit(
      ruleRegistry,
      engine,
      'civ2-wonder:unit/upgraded/emit'
    );

    known.set(player, new Set([Advance29]));
    upgradeUnits(player, { ...options, ruleRegistry, unitRegistry, cause });

    expect(events).to.deep.equal(
      units.map((unit) => [unit, Row3, Row6, cause])
    );
    expect(told).to.deep.equal([false, false, false]);
  });

  it('should leave a unit upgraded but unannounced when a rule throws, and tell the rest when a listener throws', (): void => {
    const { engine, events, ruleRegistry, unitOf } = setUp(),
      broken = new RuleRegistry(),
      unit = unitOf(Row3);

    registerUpgradedEmit(broken, engine);
    broken.register(
      new Upgraded(
        new Effect((): void => {
          throw new Error('rule');
        })
      )
    );

    expect(() =>
      upgradeUnit(unit, Row6, undefined, { ruleRegistry: broken })
    ).to.throw('rule');
    expect(unit).to.be.instanceOf(Row6);
    expect(events).to.deep.equal([]);

    // Two engines' emitters in one pass: the first engine's listener throws, and the second still hears.
    const other = new Engine(),
      heard: unknown[][] = [],
      next = unitOf(Row3);

    engine.on('unit:upgraded', (): void => {
      throw new Error('listener');
    });
    other.on('unit:upgraded', (...args: unknown[]) => heard.push(args));
    ruleRegistry.register(
      ...upgradedRules('test:set', { engine }),
      ...upgradedRules('test:mirror', { engine: other })
    );

    expect(() => upgradeUnit(next, Row6, undefined, { ruleRegistry })).to.throw(
      'listener'
    );
    expect(heard).to.deep.equal([[next, Row3, Row6]]);
  });
});
