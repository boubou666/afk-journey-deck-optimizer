# AFK Journey Homestead Deck Optimizer

Finds the best process card deck for every item in the Kitchen, Forge and Alchemy Workshop of AFK Journey.

**Open it here: https://boubou666.github.io/afk-journey-deck-optimizer/**

It simulates every possible deck thousands of times, because cards are flipped in random order, and shows your chance of reaching each star level.

- Pick a building, then an item, to see its best deck.
- Open the "Level up" tab to see which recipes to craft, and in what order, to unlock your remaining card levels.
- Set your own card levels and copies under "Your process cards". They are saved in your browser only.
- A few card texts are ambiguous. Those rules are switches under "Fine-tuning", and most odds have not been checked against real crafts yet. Four Frost Dagger crafts so far: Reforge does not count as an effect for Pyroburst, and colors start at 1.

## Run it locally

Download the repo and open `index.html`. There is nothing to install.

- `items.js`: cards, items and star levels
- `engine.js`: the simulator
- `test.js`: rule tests, run with `node test.js`

## License

The code is under the [MIT License](LICENSE). It does not cover the game's artwork in `art/`.

## Credits

Unofficial fan project, not affiliated with the makers of AFK Journey. The game's artwork, in `art/`, belongs to its respective owners.
