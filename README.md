# Linnan juhlat: The Handshake Line

You are the President, greeting guests at the Independence Day Reception on 6 December. Catch each guest's hand as they reach the line, grip it just right, and keep the queue from growing out the door. Every handshake that lands perfectly keeps the evening on schedule. Every fumble makes someone's day a little worse.

## How to play

- **Mouse:** move your hand to a guest's hand, then click to grip.
- **Touch:** tap the guest's hand.
- **Yappers:** talkative guests start a speech bubble and babble at you. Hold them on with a wiggle or fast taps until the "Polite exit" bar fills, then send them on their way.
- **Scoring:** perfect and good catches score points. Fingertips, wrist, and air are fumbles.
- **Round:** the in-game clock runs from 18:30 to 20:30, compressed into 2.5 minutes, with a short break at 19:30. Fall behind schedule and the queue grows.
- Your best score is saved in the browser.

## Run locally

```sh
python -m http.server 8000
```

Then open http://localhost:8000.

## Run tests

Requires Node 20 or newer. No dependencies to install.

```sh
npm test
```

## Deploy

The game is hosted with GitHub Pages from the `main` branch, root folder:
https://nikohalva.github.io/Independence-Day-Reception/

## Tech

Plain HTML, CSS, and JavaScript ES modules. three.js 0.160.0 is loaded through an import map. Sound is synthesized with the Web Audio API. There is no build step.

## Credits

All characters and names in this game are invented. The game is an affectionate tribute to the Independence Day Reception. It is not affiliated with the Office of the President of the Republic of Finland.
