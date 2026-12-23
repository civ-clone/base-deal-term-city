import {
  generateGenerator,
  generateWorld,
} from '@civ-clone/core-world/tests/lib/buildWorld';
import Build from '@civ-clone/core-city-build/Rules/Build';
import BuildCost from '@civ-clone/core-city-build/Rules/BuildCost';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityTerm from '../CityTerm';
import CanGainCity from '@civ-clone/core-city/Rules/CanGainCity';
import Captured from '@civ-clone/core-city/Rules/Captured';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import GrowthCost from '@civ-clone/core-city-growth/Rules/Cost';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Term from '@civ-clone/core-deal/Term';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermOrder from '@civ-clone/core-deal/Rules/TermOrder';
import Tiles from '@civ-clone/core-city/Rules/Tiles';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-yield/Yield';
import { Order, carryOut } from '@civ-clone/core-deal/carryOut';
import { checkDeal } from '@civ-clone/core-deal/settle';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { expect } from 'chai';
import { handOver } from '../handOver';
import register from '../registerRules';

class Chariot extends Unit {}
class Temple extends CityImprovement {}

const setUp = async () => {
  const game = new Game(),
    world = await generateWorld(
      generateGenerator(20, 20),
      game.rules,
      game.landMasses
    ),
    [a, b, c] = Array.from({ length: 3 }, () => new Player(game.rules));

  game.rules.register(
    new Tiles(new Effect((city: City) => city.tile().getSurroundingArea(1))),
    new TermInRules(new Effect((): boolean => true))
  );
  register(game);
  game.players.register(a, b, c);
  [a, b].forEach((player) =>
    game.playerWorlds.register(new PlayerWorld(player, world, game.rules))
  );

  return {
    a,
    b,
    c,
    city: (player: Player, x: number, y: number): City => {
      const city = new City(
        player,
        world.get(x, y),
        `${x},${y}`,
        game.rules,
        game.workedTiles
      );

      game.cities.register(city);
      game.cityBuilds.register(
        new CityBuild(city, game.availableCityBuildItems, game.rules)
      );

      return city;
    },
    game,
    give: (...cities: City[]): Promise<void> =>
      carryOut(
        new Deal(a, b, ...cities.map((city) => new CityTerm(a, b, city))),
        game.rules
      ),
    offered: (): City[] =>
      choicesOf(a, b, CityTerm, game.rules).map((term) =>
        (term as CityTerm).city()
      ),
    seen: (player: Player) => game.playerWorlds.getByPlayer(player),
    unit: (player: Player, home: City | null, x: number, y: number): Unit => {
      const unit = new Chariot(home, player, world.get(x, y), game.rules);

      game.units.register(unit);

      return unit;
    },
    why: (...cities: City[]): string | null =>
      checkDeal(
        new Deal(a, b, ...cities.map((city) => new CityTerm(a, b, city))),
        game.rules
      )?.reason ?? null,
    world,
  };
};

describe('CityTerm', (): void => {
  it('is neither offered to nor valid for one who can’t have the city', async (): Promise<void> => {
    const { a, b, city, game, offered, seen, why } = await setUp();

    city(a, 2, 2);

    const second = city(a, 8, 8);

    seen(b).register(second.tile());

    expect(offered()).to.eql([second]);
    expect(why(second)).to.equal(null);

    game.rules.register(
      new CanGainCity(
        new Effect((city: City, player: Player): boolean => player !== b)
      )
    );

    expect(offered()).to.eql([]);
    expect(why(second)).not.to.equal(null);
  });

  it('is not one of more than the other may gain at once', async (): Promise<void> => {
    const { a, b, city, game, why } = await setUp(),
      [, first, second] = [city(a, 1, 1), city(a, 8, 8), city(a, 12, 12)];

    // Room for one more.
    game.rules.register(
      new CanGainCity(
        new Effect(
          (city: City, player: Player, alongside: number): boolean =>
            player !== b || alongside < 1
        )
      )
    );

    expect([why(first), why(second), why(first, second)]).eql([
      null,
      null,
      'together',
    ]);
  });

  it('gives the city as it stands, and isn’t a capture', async (): Promise<void> => {
    const { a, b, city, game, give } = await setUp(),
      [kept, given] = [city(a, 2, 2), city(a, 8, 8)],
      temple = new Temple(given, game.rules),
      told: unknown[] = [];

    let captured = 0;

    game.cityImprovements.register(temple);
    game.rules.register(new Captured(new Effect((): void => void captured++)));
    game.engine.on('city:transferred', (...what: unknown[]) =>
      told.push(...what)
    );

    await give(given);

    expect([kept.player(), given.player()]).eql([a, b]);
    expect(game.cities.getByPlayer(b)).eql([given]);
    expect(game.cityImprovements.getByCity(given)).eql([temple]);
    expect(told).eql([given, b, a]);
    expect(captured).equal(0);
  });

  it('gives its owner’s units in it, and homes those that are away in the nearest city left', async (): Promise<void> => {
    const { a, b, c, city, give, unit } = await setUp(),
      [far, given, near] = [city(a, 1, 1), city(a, 8, 8), city(a, 11, 8)],
      inside = unit(a, given, 8, 8),
      visiting = unit(a, far, 8, 8),
      homeless = unit(a, null, 8, 8),
      guest = unit(c, null, 8, 8),
      away = unit(a, given, 9, 8),
      elsewhere = unit(a, far, 9, 8);

    await give(given);

    expect(
      [inside, visiting, homeless, guest, away, elsewhere].map((one) => [
        one.player(),
        one.city(),
      ])
    ).eql([
      [b, given],
      [b, given],
      [b, given],
      [c, null],
      [a, near],
      [a, far],
    ]);
  });

  it('doesn’t home a unit in a city that goes on the same deal', async (): Promise<void> => {
    const { a, city, give, unit } = await setUp(),
      [kept, first, second] = [city(a, 1, 1), city(a, 8, 8), city(a, 11, 8)],
      away = unit(a, first, 9, 9);

    await give(first, second);
    expect([away.player(), away.city()]).eql([a, kept]);
  });

  it('shows its new owner the tiles it can work', async (): Promise<void> => {
    const { a, city, give, seen, world, b } = await setUp();

    city(a, 1, 1);
    await give(city(a, 8, 8));
    expect(seen(b).entries().length).equal(9);
    expect(seen(b).includes(world.get(9, 9))).true;
  });

  it('ends what its last owner had it do, but goes on with what its new one could build', async (): Promise<void> => {
    const { a, b, city, game, give } = await setUp();

    city(a, 1, 1);
    game.rules.register(
      // Only its first owner may build a Temple.
      new Build(
        new Effect(
          (one: City, Item: unknown) =>
            new Criterion(() => Item !== Temple || one.player() === a)
        ) as any
      )
    );
    game.availableCityBuildItems.register(Temple as any, Chariot as any);

    const builds = [Temple, Chariot].map((Item, index) => {
      const build = game.cityBuilds.getByCity(city(a, 8, 3 + index * 4));

      build.build(Item as any);
      build.enqueue(Chariot as any);
      build.setAuto(true);
      build.setLocked(true);

      return build;
    });

    await give(...builds.map((build) => build.city()));
    expect(
      builds.map((build) => [
        build.city().player(),
        build.building()?.item() ?? null,
        build.auto(),
        build.queued(),
        build.locked(),
      ])
    ).eql([
      [b, null, false, [], false],
      [b, Chariot, false, [], false],
    ]);

    // Nor is it locked again for its first owner, if they get it back.
    builds.forEach((build) => handOver(game, build.city(), a));
    expect(builds.map((build) => build.locked())).eql([false, false]);
  });

  it('costs what it does its new owner, to build in and to grow', async (): Promise<void> => {
    const { a, city, game, give } = await setUp();

    city(a, 1, 1);
    game.rules.register(
      new Build(new Effect(() => new Criterion(() => true)) as any),
      new BuildCost(
        new Effect(
          (item: unknown, one: City) => new Yield(one.player() === a ? 40 : 24)
        ) as any
      ),
      new GrowthCost(
        new Effect((growth: CityGrowth) =>
          growth.city().player() === a ? 20 : 12
        )
      )
    );
    game.availableCityBuildItems.register(Chariot as any);

    const given = city(a, 8, 8),
      build = game.cityBuilds.getByCity(given),
      growth = new CityGrowth(given, game.rules),
      costs = () => [build.cost().value(), growth.cost().value()];

    game.cityGrowth.register(growth);
    build.build(Chariot as any);
    expect(costs()).eql([40, 20]);
    await give(given);
    expect(costs()).eql([24, 12]);
  });

  it('is on its new owner’s map before the rules that follow a transfer', async (): Promise<void> => {
    const { a, b, city, game, give, seen } = await setUp(),
      given = city(a, 8, 8),
      known: boolean[] = [];

    city(a, 1, 1);
    game.rules.register(
      new Transferred(
        new Effect((one: City) => {
          known.push(seen(b).includes(one.tile()));
        })
      )
    );
    await give(given);
    expect(known).eql([true]);
  });

  it('goes before anything else, whoever puts the deal', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      given = city(a, 8, 8),
      had: Player[] = [];

    class Other extends Term {}
    // As a treaty is.
    class First extends Term {}

    city(a, 1, 1);
    game.rules.register(
      new TermOrder(
        new Criterion((term: Term) => term instanceof First),
        new Effect((): number => Order.Treaty)
      ),
      new TermCarriedOut(
        new Criterion(
          (term: Term) => term instanceof Other || term instanceof First
        ),
        new Effect(() => {
          had.push(given.player());
        })
      )
    );
    await carryOut(
      new Deal(
        b,
        a,
        new Other(b, a),
        new First(b, a),
        new CityTerm(a, b, given)
      ),
      game.rules
    );
    expect(had).eql([b, b]);
  });

  it('isn’t handed to whoever has it, nor once it is gone', async (): Promise<void> => {
    const { a, b, city, game } = await setUp(),
      [kept, gone] = [city(a, 1, 1), city(a, 8, 8)];

    let told = 0;

    game.engine.on('city:transferred', () => told++);
    gone.destroy();
    handOver(game, kept, a);
    handOver(game, gone, b);
    expect([told, gone.player()]).eql([0, a]);
  });

  it('is one of its giver’s, still standing, and not their capital', async (): Promise<void> => {
    const { a, b, city, game, why } = await setUp(),
      [capital, mine, lost, theirs] = [
        city(a, 1, 1),
        city(a, 8, 8),
        city(a, 12, 12),
        city(b, 15, 15),
      ];

    game.cityImprovements.register(new Palace(capital, game.rules));
    lost.destroy();
    expect([capital, mine, lost, theirs].map((one) => why(one))).eql([
      'invalid',
      null,
      'invalid',
      'invalid',
    ]);
    expect(why(mine, mine)).equal('repeated');
  });

  it('is never the last its giver has, however many go at once', async (): Promise<void> => {
    const { a, b, city, game, offered, seen, why } = await setUp(),
      [first, second] = [city(a, 1, 1), city(a, 8, 8)];

    seen(b).register(first.tile(), second.tile());
    expect([why(first), why(first, second)]).eql([null, 'together']);
    expect(offered()).eql([first, second]);

    second.destroy();
    expect(why(first)).equal('together');
    expect(offered()).eql([]);

    // One coming the other way doesn't count.
    const theirs = city(b, 12, 12);

    city(b, 15, 15);
    expect(
      checkDeal(
        new Deal(a, b, new CityTerm(a, b, first), new CityTerm(b, a, theirs)),
        game.rules
      )?.reason
    ).equal('together');
  });

  it('offers only what the other has seen, and not the capital', async (): Promise<void> => {
    const { a, b, c, city, game, offered, seen } = await setUp(),
      [capital, known, hidden] = [
        city(a, 1, 1),
        city(a, 8, 8),
        city(a, 12, 12),
      ];

    game.cityImprovements.register(new Palace(capital, game.rules));
    seen(b).register(capital.tile(), known.tile());
    expect(offered()).eql([known]);

    // A player with no map of their own, as in a game that keeps none, is offered them all.
    expect(
      choicesOf(a, c, CityTerm, game.rules).map((term) =>
        (term as CityTerm).city()
      )
    ).eql([known, hidden]);
  });

  it('is known to a saved game', async (): Promise<void> => {
    expect((await setUp()).game.classes.get('CityTerm')).equal(CityTerm);
  });
});
