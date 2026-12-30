# AFK Journey Homestead Deck Optimizer

Finds the best process card deck for every item in the Kitchen, Forge and Alchemy Workshop of AFK Journey.

**Open it here: https://boubou666.github.io/afk-journey-deck-optimizer/**

It simulates every possible deck thousands of times, because cards are flipped in random order, and shows your chance of reaching each star level.

- Pick a building, then an item, to see its best deck.
- Open the "Level up" tab to see which recipes to craft, and in what order, to unlock your remaining card levels. The order gives the most stars for your energy. Fill in the energy you have to see how far it gets you.
- Set your building level, card levels and copies under "Your process cards", from level 1 up. They are saved in your browser only.
- "Copy my setup link", in the "Level up" tab, makes a link with your levels, copies and crafts made, for a friend or another device. The setup is inside the link itself and is not sent to any server. Opening one does not touch your own setup unless you choose "Use as my setup".
- The simulator was checked against a handful of real crafts and against the odds the Yaphalla Community published for 38 decks: 30 agree within about half a percent. Midnight Tea, Lightproof Brush, Armored Bodysuit, Earth Antidote and Healthy Candied Skewer are off by 2 to 8 points for some star levels. The open questions are switches under "Fine-tuning".

## Run it locally

Download the repo and open `index.html`. There is nothing to install.

- `items.js`: cards, items and star levels
- `engine.js`: the simulator
- `test.js`: rule tests, run with `node test.js`

## License

The code is under the [MIT License](LICENSE). It does not cover the game's artwork in `art/`.

## Credits

Card levels, copies, unlock requirements and energy costs come from the [Yaphalla Community's Homestead spreadsheet](https://docs.google.com/spreadsheets/d/e/2PACX-1vTkwoy0_IKEWZZWoCebVXn3zNEVOGbAvTdtn4d1tznfqT5n9SdnKM0oIIo6fCDFV2SharTIEnOx91v3/pubhtml) by Pedia, with thanks to Sumra, toobles and everyone credited there. [austinmh12's crafting calculator](https://github.com/austinmh12/afk-journey-crafting) helped work out how some cards behave.

Unofficial fan project, not affiliated with the makers of AFK Journey. The game's artwork, in `art/`, belongs to its respective owners.
