# base-deal-term-city

`CityTerm`: a city, which becomes the other player's as the deal is made.

- It goes as it stands (`City#transfer`), with its people, its buildings and its giver's units in it (`unitsOf`). None of
  what a capture does happens to it. What a rule set makes of a unit that changes sides still does: under Civilization's
  rules it arrives as a new one would, not a veteran and with no moves.
- It goes before anything else on the deal, so nothing else on it ends up in the city.
- A unit homed in it but away stays its giver's, homed in the nearest city they have left.
- It comes off Auto, its queue is emptied, and it goes on with what it was building only if its new owner could build
  that, at their price. They see the tiles it can work.
- `city:transferred` is emitted once it is theirs, with the city, who has it and who had it.
- A player can't give their capital (the city with their Palace) or the last city they have.
- They can only choose from those on tiles the other player has found, so the list doesn't show where the rest are.

`handOver(game, city, to)` does the same without a deal. Whether the city may go, the capital and the last one included,
is for whoever calls it.

Whether a game has it is the rule set's (`TermInRules`), and so is what it is worth.
