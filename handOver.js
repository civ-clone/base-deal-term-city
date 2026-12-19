"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handOver = exports.unitsOf = void 0;
// The nearest of `cities` to `unit`, the first founded of two as near.
const nearestTo = (unit, cities) => {
    var _a, _b;
    return (_b = (_a = cities
        .map((city) => [
        city,
        unit.tile().distanceFrom(city.tile()),
    ])
        .sort(([, a], [, b]) => a - b)[0]) === null || _a === void 0 ? void 0 : _a[0]) !== null && _b !== void 0 ? _b : null;
};
/**
 * Who goes with `city`, and who is left without a home: its owner's units in it, whichever city they are homed in, and
 *  their units that are homed in it but stand elsewhere, which stay theirs.
 */
const unitsOf = (game, city) => {
    const own = (unit) => !unit.destroyed() && unit.player() === city.player(), inside = game.units.getByTile(city.tile()).filter(own);
    return {
        inside,
        away: game.units
            .getByCity(city)
            .filter((unit) => own(unit) && !inside.includes(unit)),
    };
};
exports.unitsOf = unitsOf;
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
const handOver = (game, city, to) => {
    const from = city.player();
    if (city.destroyed() || from === to) {
        return;
    }
    const { inside, away } = (0, exports.unitsOf)(game, city);
    // Seen before anything works out what its new owner can do there, as the rules of a transfer do.
    game.playerWorlds
        .getBy('player', to)
        .forEach((world) => world.register(city.tile(), ...city.tiles().entries()));
    city.transfer(to);
    const left = game.cities
        .getByPlayer(from)
        .filter((other) => !other.destroyed());
    inside.forEach((unit) => unit.transfer(to, city));
    away.forEach((unit) => unit.setCity(nearestTo(unit, left)));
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
exports.handOver = handOver;
exports.default = exports.handOver;
//# sourceMappingURL=handOver.js.map