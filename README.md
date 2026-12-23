# Dusty

**A tiny you, living in your room. Take care of them, and you take care of yourself.**

**[Play it in your browser](https://meetdave-25.github.io/Dusty/)**

![A small character stands in a pixel art room as it fills with dishes, laundry and dust bunnies, then dances as each mess is cleaned](docs/demo.gif)

Make a character that looks like you. They get hungry, thirsty and sleepy when you probably are too. Eat something for real, tap the kitchen, and they walk over and eat with you. Tap the bed at night and they go to sleep.

Their home gets messy when yours does. Plates pile up, the plant droops and dust bunnies move in. Do the real chore, tap its mess, and watch it get wiped away.

- **Use your real room.** Take a photo and place your bed, sink and floor on it. Keep it real or turn it into retro pixels.
- **They look for you.** Get a daily calendar reminder that works even when Dusty is closed, or notifications while it's open in the background.
- **No guilt.** No streaks to lose, your character never dies, and a mess never gets worse than "pretty messy".
- **Going away?** Pause your home and nothing gets dusty until you're back.
- **Your own chores.** Add anything, at any interval. It can show up as a mess or a sticky note.
- **Private.** No account and no tracking. Your chores and room photo stay in your browser.
- **Works offline**, on phones and computers, and can be installed as an app.
- **There is a cat.** You can pet the cat.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install and no build step.

```sh
npm start
```

Open http://localhost:4173, or http://localhost:4173/?demo to watch a day pass every 3 seconds.

To host your own copy, serve this folder from any static host. On GitHub, go to Settings → Pages and deploy from your main branch.

Everything is saved per browser, so clearing your browser data removes it, and nothing syncs between devices yet.

## Add your own mess

Every mess is one small object with a `draw` function, so a litter box or a messy desk makes a great first contribution. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
