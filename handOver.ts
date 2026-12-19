import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';

// The nearest of `cities` to `unit`, the first founded of two as near.
const nearestTo = (unit: Unit, cities: City[]): City | null =>
  cities
    .map((city): [City, number] => [
      city,
      unit.tile().distanceFrom(city.tile()),
    ])
    .sort(([, a], [, b]) => a - b)[0]?.[0] ?? null;

/**
 * Who goes with `city`, and who is left without a home: its owner's units in it, whichever city they are homed in, and
 *  their units that are homed in it but stand elsewhere, which stay theirs.
 */
export const unitsOf = (
  game: Game,
  city: City
): { inside: Unit[]; away: Unit[] } => {
  const own = (unit: Unit): boolean =>
      !unit.destroyed() && unit.player() === city.player(),
    inside = game.units.getByTile(city.tile()).filter(own);

  return {
    inside,
    away: game.units
      .getByCity(city)
      .filter((unit) => own(unit) && !inside.includes(unit)),
  };
};

/**
 * Gives `city` to `to`, as it stands (`City#transfer`): with its people, its buildings and the units in it. None of what
 *  a capture does happens to it.
 *
 * A unit homed in it but away stays its owner's, homed in the nearest of the cities they have left. What its last owner
 *  had it do ends: it isn't on Auto, has nothing queued, and goes on with what it was building only if its new owner
 *  could build that, at their price. They see the tiles it can work. `city:transferred` is emitted, with who has it and who had it.
 *
 * Whether the city may be given is for whoever calls it: nothing here keeps its owner a capital, or any city at all.
 */
export const handOver = (game: Game, city: City, to: Player): void => {
  const from = city.player();

  if (city.destroyed() || from === to) {
    return;
  }

  const { inside, away } = unitsOf(game, city);

  // Seen before anything works out what its new owner can do there, as the rules of a transfer do.
  game.playerWorlds
    .getBy('player', to)
    .forEach((world) => world.register(city.tile(), ...city.tiles().entries()));
  city.transfer(to);

  const left = game.cities
    .getByPlayer(from)
    .filter((other) => !other.destroyed());

  inside.forEach((unit) => unit.transfer(to, city));
  away.forEach((unit) => unit.setCity(nearestTo(unit, left) as City));
  // Not in a game that has no building.
  game.cityBuilds
    .entries()
    .filter((cityBuild) => cityBuild.city() === city)
    .forEach((cityBuild) => {
      cityBuild.setAuto(false);
      cityBuild.clearQueue();
      // Or it would be locked again if it ever came back.
      cityBuild.setLocked(false);
      cityBuild.revalidate();
      // Either may cost its new owner more or less.
      cityBuild.reprice();
    });
  game.cityGrowth.getBy('city', city).forEach((growth) => growth.setCost());

  game.engine.emit('city:transferred', city, to, from);
};

export default handOver;
