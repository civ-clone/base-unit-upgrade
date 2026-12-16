# base-unit-upgrade

Upgrading units to a newer type: which type a unit becomes (the `UpgradeTarget` rules, or a rule set's unit table),
upgrading one unit or every eligible unit of a player's, the `Upgraded` rules that say what an upgrade takes away and
tell the client, with the upgrade's cause, and the rules a Wonder that upgrades units is made of.

A library: no `main` and no `index`, so installing it registers nothing and changes no game. A rule set imports what it
needs from `lib/`.

## Which type a unit becomes

`upgradeTarget(unit, options)` answers a type or `null`, following OpenCiv2's `civ_leonardo_upgrade`
(`src/auto/civ.cpp`):

1. **The upgrading advance** is the advance that makes the unit's type obsolete (`obsoletedBy`), unless one of
   `upgradeAdvances` replaces it for this unit. The first that answers anything but `undefined` wins.
2. The unit's player must have that advance (`hasAdvance`).
3. **A target** is a type in `types` whose `prerequisite` is that advance, whose `role` is the unit's type's role, and
   whose `hold` is at least the unit's type's hold. So a ship that carries two never becomes one that carries none.
4. **Of several targets, the last** in `types` wins: the original loops over its whole table with no `break`.

Every answer is about a type, never a unit, and comes from the rule set's own unit table, so give `types` in the
table's order. A type with no role (`null`) never upgrades.

**The unit's own type is a candidate** like any other, as in the original. That can only happen when an
`upgradeAdvances` entry gives a type its own prerequisite. The unit then "upgrades" to its own type: nothing about it
changes, but `upgradeUnits` counts it and runs the `Upgraded` rules, so it loses its veteran status and `unit:upgraded`
is emitted with the same type twice, as the original clears the flag and tells the player each time.

**One step at a time.** A unit becomes its target even when the target is itself obsolete, and goes on at the next
call, as in the original.

`rolesIn(ruleRegistry)` reads the roles from a game's `UnitRoles` rules (`@civ-clone/base-unit-role`).

### Weaker units of a role

`weakerUnitsOfRole({ role, defence, below, Advance, hasAdvance, roleOf })` is an `upgradeAdvances` entry: units of
`role` whose type's defence (from the table, not the unit's yield) is below `below` upgrade with `Advance` once their
player has it, whatever makes their type obsolete. Civilization II gives defensive units weaker than its defence-3
gunpowder unit that gunpowder unit's advance, so the oldest defenders skip their intermediate type.

## The `UpgradeTarget` rules

`UpgradeTarget` (`lib/Rules/UpgradeTarget`) answers `(unit) => type | null`: what the unit would become if it were
upgraded now. `upgradeTargetOf(unit, ruleRegistry)` (`lib/upgradeTargets`) gives the first answer, by priority, that
isn't `null`. It's the one question for anything that upgrades a unit, or says what a unit upgrades to. Two builders
make the rule:

- `tableTargets(id, options)` answers as `upgradeTarget` does, from a rule set's unit table.
- `replacedByTargets(id, { hasAdvance, requirementRegistry, accept })` answers from the game's requirement entries. A
  unit whose type is obsolete for its player (an `obsoletedBy` entry its player's advances meet) becomes the first type
  its `replacedBy` entries name whose `requires` entries its player's advances meet. Only advances are weighed: an
  `obsoletedBy` entry that needs anything else never counts as met, and a `requires` target that isn't an advance
  (where the unit is built) never stops it. `accept(unit, Target)` narrows the path, to the same role say.

### Refusing an upgrade

An `UpgradeAllowed` rule (`lib/Rules/UpgradeAllowed`) answers `(unit, Target) => boolean`: whether `unit` may become
`Target` as things stand, such as whether its player has what one needs. One `false` stops it, and the unit has no
target: the next answer isn't tried. `mayUpgrade(unit, Target, ruleRegistry)` (`lib/mayUpgrade`) asks them.
`upgradeTargetOf` and `upgradeUnits` ask already. Anything that works out a target another way should ask too.

## Upgrading

`upgradeUnit(unit, Target, cause, registries)` upgrades one unit: `changeType`, then the `Upgraded` rules with
`(unit, from, cause)`. It returns `[unit, from, to]`. Whether the unit may be upgraded, and what that costs, is the
caller's business.

`upgradeUnits(player, options)` upgrades every unit of `player`'s that has a target, one step each, in the order
`unitRegistry` holds them, and returns `[unit, from, to]` for each. For each unit it calls `changeType`, then runs the
`Upgraded` rules with `(unit, from, cause)`, where `cause` is `options.cause`.

When to call it is up to the rule set. The original calls it for the holder of its upgrading wonder after each advance
the holder discovers, when the wonder is completed, and for the new owner when the wonder's city is captured.

### The same unit, a new type

`changeType(unit, Type)` makes the unit an instance of `Type` **in place**, as the original rewrites the unit's type and
nothing else. The unit stays the same object, as a transferred unit does (`Unit#transfer`), so everything about it and
everything that points at it stays valid:

- its id, tile, owner and home city;
- its damage, in hit points lost (the original keeps it as it is);
- its orders and busy state, so a fortified unit stays fortified;
- its unit improvements, its cargo, its pending effects.

Its class is read from the object whenever it's saved, so a save follows. **A client doesn't learn of the change by
itself:** nothing re-sends the unit, so a client must handle `unit:upgraded` (the unit and its tile).

**Transports:** no constructor runs, so neither do the new type's field initialisers. The only ones a unit type has today
are core-unit-transport's `Transport(Base)` mixin's two registries. A unit that becomes a transport gets
`transportRegistry` and `transportRuleRegistry` (options of `changeType` and `upgradeUnits`; default the same instances
the mixin's fields default to). After a load a game injects its own, so a rule set passes the game's registries. A
unit that stops being a transport loses the two fields, which would otherwise be saved. A unit type that declares any
other instance field would be left without it, so such a type needs handling in `changeType` before units can be
upgraded to it.

**Moves:** the original keeps the moves *spent* this turn, so the unit has its new type's movement less what it had
already spent, and never less than 0.

Creating a new unit instead would run the `Created` rules (full moves, veteran from a barracks, `unit:created`) and the
`Destroyed` rules (a loss counted, cargo lost at sea), and leave transport manifests, unit improvements and pending
effects pointing at the old unit.

## The `Upgraded` rules

`Upgraded` (`lib/Rules/Upgraded`) runs with `(unit, from, cause)` once the unit is its new type.

**The cause** (`lib/UpgradeCause`) says why: `{ kind: 'wonder', Wonder }` (`wonderCause(Wonder)`) or
`{ kind: 'paid', cost }`. A plugin adds a kind of its own by declaration merging on `UpgradeCauseMap`. A caller that
gives none (as 0.1's did) gives `undefined`, and a rule written for 0.1, with two arguments, works as it did.

`upgradedRules(prefix, options)` builds them, in this order:

1. `<prefix>/lose-improvements` takes away the unit improvements of `loses`. The original clears the veteran flag and
   nothing else, so Civilization II passes its veteran improvement. Left out when `loses` is empty. With `cause` (a
   pattern such as `{ kind: 'wonder', Wonder: LeonardosWorkshop }`, or a filter), only upgrades of that cause lose
   them, so a paid upgrade in the same game keeps its veteran status.
2. `<prefix>/emit` emits `unit:upgraded`, as 0.1 did. Left out with `emit: false`.

**One emitter.** `registerUpgradedEmit(ruleRegistry, engine, id)` registers the rule that emits `unit:upgraded`
unless the registry has it already, under whatever id, so a rule set and an add-on that both upgrade units each call it
and a unit is announced once. The first to call it names it: `id` defaults to `base-unit-upgrade:unit/upgraded/emit`
(`UPGRADED_EMIT_RULE`), and a rule set passes its own to keep its rules under its prefix. It runs at `Low` priority, after the rules that change the unit. It emits `unit:upgraded`
with `(unit, from, to, cause)`, or `(unit, from, to)` when there is no cause, one event per unit, for a client's notice.
The original tells a human player once per old type in each run; a client can group the events the same way. Pass
`emit: false` to `upgradedRules` when using it.

It registers nothing when the registry has an emitter now: one it registered, or a rule that has replaced it by its
id; `upgradedRules`' own `<prefix>/emit`; or any rule with the id asked for, which is taken to be the set's own. A
registry whose emitter was unregistered gets a new one, so to silence it, replace it with a rule that keeps its id, or
disable it. A replacement with no id (`RuleRegistry#replace` allows one) or another id doesn't count, and the next call
brings the emitter back: it only knows what the registry holds now, so that a registry that drops its rules and asks
again isn't left silent (#5 has the trade-off).

Within `upgradeUnit`, the emit rules don't send the event themselves: it goes once all the `Upgraded` rules for the
unit have run, so a client hears of the unit as every rule left it. It goes once per unit and engine, however many emit
rules asked (an add-on's and a set's 0.1-style `<prefix>/emit`, say), and a unit whose rules run inside another's
upgrade is announced too. Outside `upgradeUnit`, an emit rule sends it at once, as 0.1 did.

If an `Upgraded` rule throws, `upgradeUnit` throws and nothing is announced for that unit, but the unit stays upgraded:
its type has changed before the rules run. If a listener throws while the announcements are sent, the rest are still
sent and the first error is thrown afterwards. Which upgrades are in progress is kept in the module, so every package
that upgrades units has to share one copy of base-unit-upgrade (as `civ duplicates` checks in web-renderer).

## A Wonder that upgrades units

`wonderUpgradeRules(Wonder, options)` (`lib/wonderUpgradeRules`) makes the three rules of a Wonder like Civilization
II's Leonardo's Workshop, each returned on its own so a rule set registers each where its order needs it:

- `advance`, a `Complete` rule: after each advance its holder is given, however they got it.
- `built`, a `BuildingComplete` rule: when it is completed.
- `captured`, a `Captured` rule: for the captor, when its city is taken. With `waitForRule`, the id of a `Captured`
  rule that gives the captor an advance later (one their client chooses), the pass waits for that advance and runs
  straight after its own, so a unit can go two steps.

Each runs `wonderUpgrade(Wonder, options)`: while the holder has the Wonder and it still works (base-wonder's
`playerOwnsWonder`), `upgradeUnits` with the cause `{ kind: 'wonder', Wonder }`. `advanceUpgradeRule`,
`builtUpgradeRule` and `capturedUpgradeRule` build them one at a time, sharing an `upgradeWait()`.

```ts
import { rolesIn, weakerUnitsOfRole } from '@civ-clone/base-unit-upgrade/lib/upgradeTarget';
import upgradeUnits from '@civ-clone/base-unit-upgrade/lib/upgradeUnits';
import { wonderCause } from '@civ-clone/base-unit-upgrade/lib/UpgradeCause';
import upgradedRules, { registerUpgradedEmit } from '@civ-clone/base-unit-upgrade/lib/upgradedRules';

ruleRegistry.register(
  ...upgradedRules('civ2-wonder:unit/upgraded', {
    loses: [Veteran],
    cause: { kind: 'wonder', Wonder: LeonardosWorkshop },
    emit: false,
  })
);
registerUpgradedEmit(ruleRegistry, engine, 'civ2-wonder:unit/upgraded/emit');

upgradeUnits(player, {
  cause: wonderCause(LeonardosWorkshop),
  types,
  prerequisite,
  obsoletedBy,
  hold,
  role: rolesIn(ruleRegistry),
  hasAdvance,
  upgradeAdvances: [weakerUnitsOfRole({ role: DefendRole, defence, below: 3, Advance: GunpowderAdvance, hasAdvance, roleOf: rolesIn(ruleRegistry) })],
});
```

## Tests

`tests/upgradeTarget.test.ts` checks the choice against Civilization II's unit table (`RULES.TXT` `@UNITS` rows, as
civ2-unit holds them), `tests/upgradeTargets.test.ts` the `UpgradeTarget` rules, `tests/upgradeUnits.test.ts` what an
upgrade keeps and loses, `tests/cause.test.ts` the cause and the one emitter, `tests/wonderUpgradeRules.test.ts` a
Wonder's three rules, and `tests/save.test.ts` that an upgraded unit saves and loads as its new type.
