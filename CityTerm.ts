import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';

/** A city, which becomes the other player's as the deal is made, with everything in it. */
export class CityTerm extends Term {
  private _city: City;

  constructor(from: Player, to: Player, city: City) {
    super(from, to);

    this._city = city;

    this.addKey('city');
  }

  city(): City {
    return this._city;
  }

  /** A deal may have several, each a different city. */
  isSameAs(other: Term): boolean {
    return other instanceof CityTerm && other.city() === this._city;
  }
}

export default CityTerm;
