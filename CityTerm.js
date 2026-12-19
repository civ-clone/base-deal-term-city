"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CityTerm = void 0;
const Term_1 = require("@civ-clone/core-deal/Term");
/** A city, which becomes the other player's as the deal is made, with everything in it. */
class CityTerm extends Term_1.default {
    constructor(from, to, city) {
        super(from, to);
        this._city = city;
        this.addKey('city');
    }
    city() {
        return this._city;
    }
    /** A deal may have several, each a different city. */
    isSameAs(other) {
        return other instanceof CityTerm && other.city() === this._city;
    }
}
exports.CityTerm = CityTerm;
exports.default = CityTerm;
//# sourceMappingURL=CityTerm.js.map