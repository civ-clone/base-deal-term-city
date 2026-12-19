import City from '@civ-clone/core-city/City';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * Who goes with `city`, and who is left without a home: its owner's units in it, whichever city they are homed in, and
 *  their units that are homed in it but stand elsewhere, which stay theirs.
 */
export declare const unitsOf: (
  game: Game,
  city: City
) => {
  inside: Unit[];
  away: Unit[];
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
export declare const handOver: (game: Game, city: City, to: Player) => void;
export default handOver;
