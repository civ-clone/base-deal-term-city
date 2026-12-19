import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/** A city, which becomes the other player's as the deal is made, with everything in it. */
export declare class CityTerm extends Term {
  private _city;
  constructor(from: Player, to: Player, city: City);
  city(): City;
  /** A deal may have several, each a different city. */
  isSameAs(other: Term): boolean;
}
export default CityTerm;
