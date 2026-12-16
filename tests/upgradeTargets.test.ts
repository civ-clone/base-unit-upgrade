import {
  Advance29,
  Advance35,
  Row15,
  Row2,
  Row3,
  Row6,
  Row7,
  known,
  options,
} from './table';
import {
  Condition,
  Requirement,
  table,
} from '@civ-clone/core-requirement/Requirement';
import {
  replacedByTargets,
  tableTargets,
  upgradeTargetOf,
} from '../lib/upgradeTargets';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import High from '@civ-clone/core-rule/Priorities/High';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Player from '@civ-clone/core-player/Player';
import RequirementRegistry from '@civ-clone/core-requirement/RequirementRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import UpgradeAllowed from '../lib/Rules/UpgradeAllowed';
import UpgradeTarget from '../lib/Rules/UpgradeTarget';
import { expect } from 'chai';
import { upgradeTarget } from '../lib/upgradeTarget';

describe('UpgradeTarget', (): void => {
  const unitOf = (
    Type: typeof Unit,
    ruleRegistry: RuleRegistry,
    player: Player = new Player(ruleRegistry)
  ): Unit => new Type(null, player, {} as Tile, ruleRegistry);

  it('should answer null when no rule answers', (): void => {
    const ruleRegistry = new RuleRegistry();

    expect(upgradeTargetOf(unitOf(Row3, ruleRegistry), ruleRegistry)).to.null;

    ruleRegistry.register(new UpgradeTarget(new Effect((): null => null)));

    expect(upgradeTargetOf(unitOf(Row3, ruleRegistry), ruleRegistry)).to.null;
  });

  it('should answer null, and no other type, when a rule refuses the first', (): void => {
    const ruleRegistry = new RuleRegistry(),
      unit = unitOf(Row3, ruleRegistry);

    ruleRegistry.register(
      new UpgradeTarget(new High(), new Effect((): typeof Unit => Row6)),
      new UpgradeTarget(new Effect((): typeof Unit => Row7)),
      new UpgradeAllowed(new Effect((): boolean => true))
    );

    expect(upgradeTargetOf(unit, ruleRegistry)).to.equal(Row6);

    ruleRegistry.register(
      new UpgradeAllowed(
        new Effect((_: Unit, Target: typeof Unit): boolean => Target !== Row6)
      )
    );

    expect(upgradeTargetOf(unit, ruleRegistry)).to.null;
  });

  it('should answer the first type by priority, passing over nulls', (): void => {
    const ruleRegistry = new RuleRegistry();

    ruleRegistry.register(
      new UpgradeTarget(new Low(), new Effect((): typeof Unit => Row7)),
      new UpgradeTarget(new Effect((): typeof Unit => Row6)),
      new UpgradeTarget(new High(), new Effect((): null => null)),
      new UpgradeTarget(
        new High(),
        new Criterion((): boolean => false),
        new Effect((): typeof Unit => Row2)
      )
    );

    expect(upgradeTargetOf(unitOf(Row3, ruleRegistry), ruleRegistry)).to.equal(
      Row6
    );
  });

  it('should answer from the table as `upgradeTarget` does', (): void => {
    const ruleRegistry = new RuleRegistry(),
      player = new Player(ruleRegistry);

    ruleRegistry.register(tableTargets('test:unit/upgrade-target', options));

    known.set(player, new Set([Advance29, Advance35]));

    [Row2, Row3, Row6, Row7, Row15].forEach((Type: typeof Unit): void => {
      const unit = unitOf(Type, ruleRegistry, player);

      expect(upgradeTargetOf(unit, ruleRegistry)).to.equal(
        upgradeTarget(unit, options)
      );
    });

    expect(
      upgradeTargetOf(unitOf(Row2, ruleRegistry, player), ruleRegistry)
    ).to.equal(Row7);
    expect(ruleRegistry.getById('test:unit/upgrade-target')).to.not.null;
  });

  describe('replacedByTargets', (): void => {
    class Old extends Unit {}
    class Newer extends Unit {}
    class Newest extends Unit {}

    const setUp = (...entries: Requirement[]) => {
      const ruleRegistry = new RuleRegistry(),
        requirementRegistry = new RequirementRegistry(ruleRegistry),
        player = new Player(ruleRegistry),
        has = new Set<Function>(),
        hasAdvance = (who: Player, Advance: Function): boolean =>
          who === player && has.has(Advance);

      requirementRegistry.register(...entries);

      return {
        has,
        player,
        requirementRegistry,
        ruleRegistry,
        target: (accept?: (unit: Unit, Target: typeof Unit) => boolean) => {
          const rule = replacedByTargets('test:unit/replaced-by', {
            hasAdvance,
            requirementRegistry,
            accept,
          });

          return (Type: typeof Unit) =>
            rule.process(unitOf(Type, ruleRegistry, player));
        },
      };
    };

    const entries = [
      ...table('test:obsolete', 'obsoletedBy', [[Old, Advance29]]),
      ...table('test:replaced-by', 'replacedBy', [[Old, Newer, Newest]]),
      ...table('test:requires', 'requires', [
        [Newer, Advance29],
        [Newest, Advance35],
      ]),
    ];

    it('should upgrade nothing until the unit is obsolete for its player', (): void => {
      const { has, target } = setUp(...entries),
        of = target();

      expect(of(Old)).to.null;

      has.add(Advance29);

      expect(of(Old)).to.equal(Newer);
      expect(of(Newer)).to.null;
    });

    it('should take the first replacement its player can have, and only one `accept` allows', (): void => {
      const { has, target } = setUp(
        ...table('test:obsolete', 'obsoletedBy', [[Old, Advance29]]),
        ...table('test:replaced-by', 'replacedBy', [[Old, Newest, Newer]]),
        ...table('test:requires', 'requires', [
          [Newer, Advance29],
          [Newest, Advance35],
        ])
      );

      has.add(Advance29);
      expect(target()(Old)).to.equal(Newer);

      has.add(Advance35);
      expect(target()(Old)).to.equal(Newest);
      expect(
        target((unit: Unit, Target: typeof Unit): boolean => Target !== Newest)(
          Old
        )
      ).to.equal(Newer);
      expect(target((): boolean => false)(Old)).to.null;
    });

    it('should weigh advances only: a condition never makes a unit obsolete, nor stops a replacement', (): void => {
      const coastal = new Condition('test:coastal'),
        { has, target } = setUp(
          new Requirement({
            id: 'test:obsolete/Old',
            subject: Old,
            relation: 'obsoletedBy',
            targets: [coastal],
          }),
          ...table('test:replaced-by', 'replacedBy', [[Old, Newer]])
        );

      has.add(Advance29);
      expect(target()(Old)).to.null;

      const other = setUp(
        ...table('test:obsolete', 'obsoletedBy', [[Old, Advance29]]),
        ...table('test:replaced-by', 'replacedBy', [[Old, Newer]]),
        new Requirement({
          id: 'test:requires/Newer',
          subject: Newer,
          relation: 'requires',
          targets: [Advance29, coastal],
        })
      );

      other.has.add(Advance29);
      expect(other.target()(Old)).to.equal(Newer);
    });
  });
});
