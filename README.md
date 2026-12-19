# base-deal-term-city

`CityTerm`: a city, which becomes the other player's as the deal is made.

- It goes as it stands (`City#transfer`), with its people, its buildings and its giver's units in it (`unitsOf`). None of
  what a capture does happens to it.
- A unit homed in it but away stays its giver's, homed in the nearest city they have left.
- It comes off Auto, its queue is emptied, and it goes on with what it was building only if its new owner could build
  that. They see the tiles it can work.
- `city:transferred` is emitted once it is theirs, with the city, who has it and who had it.
- A player can't give their capital (the city with their Palace) or the last city they have.
- What they can choose from is only what the other player has seen, as the list would show them the rest.

`handOver(game, city, to)` does the same without a deal.

Whether a game has it is the rule set's (`TermInRules`), and so is what it is worth.
