"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const canGainCity_1 = require("@civ-clone/core-city/lib/canGainCity");
const criteria_1 = require("@civ-clone/core-deal/criteria");
const CityTerm_1 = require("./CityTerm");
const DealValid_1 = require("@civ-clone/core-deal/Rules/DealValid");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Palace_1 = require("@civ-clone/base-city-improvement-palace/Palace");
const TermCarriedOut_1 = require("@civ-clone/core-deal/Rules/TermCarriedOut");
const TermChoices_1 = require("@civ-clone/core-deal/Rules/TermChoices");
const TermValid_1 = require("@civ-clone/core-deal/Rules/TermValid");
const TermOrder_1 = require("@civ-clone/core-deal/Rules/TermOrder");
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
const defaultGame_1 = require("@civ-clone/core-game/defaultGame");
const handOver_1 = require("./handOver");
/**
 * A city as a term in `game`: any but its giver's capital, and never the last they have. What it is worth is for whoever
 *  judges deals to say, and whether a game has it is the rule set's (`TermInRules`).
 */
const register = (game) => {
    game.classes.register(CityTerm_1.default);
    const citiesOf = (player) => game.cities.getByPlayer(player).filter((city) => !city.destroyed()), isCapital = (city) => game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof Palace_1.default), 
    // Where they have a map at all: what a player hasn't seen isn't offered to them, as that would show it.
    hasSeen = (player, city) => game.playerWorlds
        .getBy('player', player)
        .every((world) => world.includes(city.tile()));
    game.rules.register(new TermChoices_1.default('base-deal-term-city:choices', (0, criteria_1.choosing)(CityTerm_1.default), new Effect_1.default((from, to) => {
        const cities = citiesOf(from);
        return cities.length > 1
            ? cities
                .filter((city) => !isCapital(city) &&
                hasSeen(to, city) &&
                (0, canGainCity_1.default)(city, to, game.rules))
                .map((city) => new CityTerm_1.default(from, to, city))
            : [];
    })), new TermValid_1.default('base-deal-term-city:valid', (0, criteria_1.termIs)(CityTerm_1.default), new Effect_1.default((term) => {
        const city = term.city();
        return (city.player() === term.from() &&
            !city.destroyed() &&
            !isCapital(city) &&
            (0, canGainCity_1.default)(city, term.to(), game.rules));
    })), new DealValid_1.default('base-deal-term-city:deal/valid/keeps-one', new Effect_1.default((deal) => deal.players().every((player) => {
        const given = deal
            .terms(player)
            .filter((term) => term instanceof CityTerm_1.default).length;
        // Not counting any they would get: a deal isn't a way to change places.
        return given === 0 || citiesOf(player).length > given;
    }))), 
    // Each city is let through alone by `TermValid`: a player with room for one more hasn't room for two.
    new DealValid_1.default('base-deal-term-city:deal/valid/room', new Effect_1.default((deal) => {
        const cityTerms = deal
            .terms()
            .filter((term) => term instanceof CityTerm_1.default);
        return cityTerms.every((term) => (0, canGainCity_1.default)(term.city(), term.to(), game.rules, cityTerms.filter((other) => other.to() === term.to()).length - 1));
    })), 
    // Before anything else on the deal: a unit given or withdrawn goes to its owner's nearest city, and would go with
    //  that if it were given afterwards. An advance given with it comes after too, so what the city was building isn't kept
    //  if only that advance allows it.
    new TermOrder_1.default('base-deal-term-city:order', (0, criteria_1.termIs)(CityTerm_1.default), new Effect_1.default(() => carryOut_1.Order.Treaty - 1)), new TermCarriedOut_1.default('base-deal-term-city:carried-out', (0, criteria_1.termIs)(CityTerm_1.default), new Effect_1.default((term) => (0, handOver_1.handOver)(game, term.city(), term.to()))));
};
exports.register = register;
// The plugin loader imports each package for this side effect.
(0, exports.register)(defaultGame_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map