import canGainCity from '@civ-clone/core-city/lib/canGainCity';
import { choosing, termIs } from '@civ-clone/core-deal/criteria';
import City from '@civ-clone/core-city/City';
import CityTerm from './CityTerm';
import Deal from '@civ-clone/core-deal/Deal';
import DealValid from '@civ-clone/core-deal/Rules/DealValid';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermChoices from '@civ-clone/core-deal/Rules/TermChoices';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import TermOrder from '@civ-clone/core-deal/Rules/TermOrder';
import { Order } from '@civ-clone/core-deal/carryOut';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { handOver } from './handOver';

/**
 * A city as a term in `game`: any but its giver's capital, and never the last they have. What it is worth is for whoever
 *  judges deals to say, and whether a game has it is the rule set's (`TermInRules`).
 */
export const register = (game: Game): void => {
  game.classes.register(CityTerm);

  const citiesOf = (player: Player): City[] =>
      game.cities.getByPlayer(player).filter((city) => !city.destroyed()),
    isCapital = (city: City): boolean =>
      game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof Palace),
    // Where they have a map at all: what a player hasn't seen isn't offered to them, as that would show it.
    hasSeen = (player: Player, city: City): boolean =>
      game.playerWorlds
        .getBy('player', player)
        .every((world) => world.includes(city.tile()));

  game.rules.register(
    new TermChoices(
      'base-deal-term-city:choices',
      choosing(CityTerm),
      new Effect((from: Player, to: Player): Term[] => {
        const cities = citiesOf(from);

        return cities.length > 1
          ? cities
              .filter(
                (city) =>
                  !isCapital(city) &&
                  hasSeen(to, city) &&
                  canGainCity(city, to, game.rules)
              )
              .map((city) => new CityTerm(from, to, city))
          : [];
      })
    ),
    new TermValid(
      'base-deal-term-city:valid',
      termIs(CityTerm),
      new Effect((term: Term): boolean => {
        const city = (term as CityTerm).city();

        return (
          city.player() === term.from() &&
          !city.destroyed() &&
          !isCapital(city) &&
          canGainCity(city, term.to(), game.rules)
        );
      })
    ),
    new DealValid(
      'base-deal-term-city:deal/valid/keeps-one',
      new Effect((deal: Deal): boolean =>
        deal.players().every((player) => {
          const given = deal
            .terms(player)
            .filter((term) => term instanceof CityTerm).length;

          // Not counting any they would get: a deal isn't a way to change places.
          return given === 0 || citiesOf(player).length > given;
        })
      )
    ),
    // Each city is let through alone by `TermValid`: a player with room for one more hasn't room for two.
    new DealValid(
      'base-deal-term-city:deal/valid/room',
      new Effect((deal: Deal): boolean => {
        const cityTerms = deal
          .terms()
          .filter((term): term is CityTerm => term instanceof CityTerm);

        return cityTerms.every((term) =>
          canGainCity(
            term.city(),
            term.to(),
            game.rules,
            cityTerms.filter((other) => other.to() === term.to()).length - 1
          )
        );
      })
    ),
    // Before anything else on the deal: a unit given or withdrawn goes to its owner's nearest city, and would go with
    //  that if it were given afterwards. An advance given with it comes after too, so what the city was building isn't kept
    //  if only that advance allows it.
    new TermOrder(
      'base-deal-term-city:order',
      termIs(CityTerm),
      new Effect((): number => Order.Treaty - 1)
    ),
    new TermCarriedOut(
      'base-deal-term-city:carried-out',
      termIs(CityTerm),
      new Effect((term: Term): void =>
        handOver(game, (term as CityTerm).city(), term.to())
      )
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
