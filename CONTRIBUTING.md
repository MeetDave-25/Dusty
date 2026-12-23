# Contributing to Dusty

Bug reports, ideas and new messes are all welcome.

## Find your way around

| File | What it does |
|---|---|
| `src/spots.js` | Everything that can get messy |
| `src/room.js` | Walls, furniture, the cat, lighting and the cleaning animation |
| `src/chores.js` | Chore timing rules, with no browser code |
| `src/figure.js` | The character: hair, clothes, moods and actions |
| `src/care.js` | Hunger, thirst, sleep and mood rules, with no browser code |
| `src/photo.js` | Using your own room photo |
| `src/maker.js` | The character maker dialog |
| `src/remind.js` | Calendar file and notification rules |
| `src/app.js` | Buttons, dialogs, saving |
| `src/sound.js` | Sound effects |

Run `npm start` to try it and `npm test` to check it.

## Add a mess

1. In `src/spots.js`, add an object like this and put it in the `SPOTS` array:

   ```js
   const litter = {
     id: 'litter', label: 'Litter box', box: [180, 130, 30, 20],
     bare: [180, 130, 30, 20],                      // area used on a room photo
     draw(p, level, t) {
       p('#33658a', 182, 140, 26, 8);              // color, x, y, width, height
       if (level > 0) p('#8f683d', 188, 138, 4, 2);
       // level 1: starting to show, 2: due, 3: properly messy
     },
   };
   ```

2. In `src/chores.js`, add a line to `PRESETS` with the same `spot` id.
3. Add a name for it to `SPOT_NAMES` in `src/app.js` and `THINGS` in `src/photo.js`.
4. Run `npm test`, then look at all four levels. `?demo` cycles through them quickly.

The room is 240 x 160 pixels. Keep the drawing inside `box`, because that area is also what people tap and what gets wiped.

## Add hair or clothes

In `src/figure.js`, add the option to `LOOKS`, then draw it in `drawMe`. It appears in the character maker by itself.

## Keep it Dusty

- Messes are cute, never gross or guilt-inducing.
- No dependencies, accounts or tracking.
- Anything that can be done by tapping the room can also be done from the chore list, for people using a keyboard or screen reader.
