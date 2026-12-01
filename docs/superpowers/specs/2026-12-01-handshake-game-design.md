# Linnan juhlat: The Handshake Line — Design

Date: 2026-12-01

## Intent

A first-person browser party game set at Finland's Independence Day Reception
(Linnan juhlat, 6 December 2026, Presidential Palace, Helsinki). The player is
President Stubb at the greeting line, catching and shaking guests' hands as fast
as the schedule demands. It is played from a GitHub Pages link by friends
watching the real broadcast, passing a laptop or phone around and comparing
scores. Target: playable by 6 December 2026.

Tone: affectionate, light-hearted tribute. Funny through fumbles and yappers,
never mocking the President, guests, or the event.

## Goals

- Instantly understandable: move your hand, catch theirs. No tutorial needed
  beyond one line of on-screen text.
- Short rounds (~2.5 minutes) so the device gets passed around.
- Works on desktop (mouse) and phone (touch), in a browser, from GitHub Pages.
- Funny fail states and yapper guests with generated sound.
- Clearly evokes the real event: palace hall, 2026 Finnish-nature theme, dress
  code, TV-broadcast framing, names stated at the handshake.

## Non-goals

- Multiplayer, online leaderboards, accounts.
- Realistic likenesses of anyone. The President is only ever seen as his own
  hands and dark tailcoat sleeves (first person). Guests are invented,
  stylized characters with invented Finnish names.
- Realistic graphics. Stylized low-poly / simple geometry is the look.
- Build tooling. No bundler, no npm install required to run.

## Anti-goals (would be a failure even if it works)

- Mean-spirited depiction of real people.
- Unfair-feeling catches (hand visibly overlapping but not counting).
- Needing audio files, fonts, or assets that require licensing.
- Anything that fails to load on GitHub Pages (absolute paths, server-only
  features).

## Constraints

- Static site hosted by GitHub Pages from the `main` branch root of
  `nikohalva/Independence-Day-Reception`.
- Repo is empty today; this is a fresh project.
- External scripts only from a pinned-version CDN via an import map.
- Audio must start only after a user gesture (browser autoplay rules).

## Approaches considered

1. **three.js, plain ES modules, no build step (chosen).** True first-person 3D
   hall with simple geometry; import map loads `three@0.160.0` from jsDelivr.
   Push to `main` = deployed. Trade-off: 3D is more work than 2D, but sells the
   "you are the President in the palace" feeling.
2. **2D canvas / Phaser with a faked first-person view.** Faster to build and
   very phone-friendly, but looks flat and less like standing in the hall.
3. **Vite + three.js with a GitHub Actions deploy.** Nicer dev experience, but a
   build step and Actions workflow add failure points for a five-day project.

Chosen by Claude (user handed over the "how"): approach 1.

## Game design (as agreed with the user)

### Core loop
- Guests step up one at a time and extend a hand. The player moves their own
  hand (mouse on desktop, finger on phone) and clicks/taps to grip.
- A good catch = handshake animation + guest's name shown and "spoken"
  (babble) + guest walks off + score.
- Each guest ideally takes ~3–4 seconds, like the real line.

### The clock
- In-game clock runs 18:30 → 20:30, compressed into ~2.5 real minutes.
- Short "break" at halftime (~19:30): a 3-second interstitial with a caption.
- A "schedule" meter: on time vs. behind. Misses, fumbles and long yapper
  holds push it toward "behind"; quick catches pull it back.
- Behind schedule makes the queue visibly pile up and guests arrive faster.

### Guest hand behaviours ("moving hands" — user's pick)
- **Steady** (e.g. veteran-generation guest): slow, predictable approach.
- **Nervous**: hand trembles around its target point.
- **Athlete**: hand shoots out fast then settles.
- **Hugger / overexcited fan**: drifts toward you erratically; catching early
  is rewarded.
- **Yapper** (user's idea, see below).

### Yappers
- Arrive already talking: speech bubble + babble audio, so players can spot
  them coming.
- Their hand gestures while talking (pointing, waving), a moving target with
  no fixed pattern.
- Once caught they hold on: the player must shake loose (wiggle mouse/finger
  or tap rapidly) to fill a "polite exit" bar while the clock runs.
- Fast escape gives a bonus and a commentator caption like
  "The President masterfully ends the conversation."
- Yapper frequency rises as the evening goes on (the punch is flowing).

### Grip quality and fails
- Perfect (palm-to-palm, centered), Good, and fails: Fingertips, Wrist grab,
  Air shake (miss entirely). Each fail has its own sound and TV-commentator
  caption. Scores reflect quality.

### Sound (all generated with Web Audio, no files)
- Babble: speech-like gibberish with a per-guest pitch; used for names and
  yapper talk.
- Handshake slap, "whoosh" miss, crowd murmur bed, simple chamber-style
  background loop, commentator jingle for captions.
- Mute toggle.

### Presentation
- Palace hall: parquet floor, white walls, chandelier, Finnish-nature 2026
  decor (birch trunks, spruce, lingonberry red accents).
- Guests: stylized figures in dress code — white tie and tails, dark suits,
  dress uniforms, long gowns, Finnish national costumes. No tuxedos.
- TV framing: "LIVE ●" bug, broadcast-style lower-third for names and
  commentator captions, score and clock in the corner.
- Start screen (title, "Tap to begin" which unlocks audio) and end screen
  (score, guests greeted, best grip streak, a rank title, "Play again").
- Best score kept in `localStorage` (wrapped in try/catch).

## Left to the builder

- Exact tuning numbers (speeds, catch radius, scoring), within the intent
  above.
- Exact geometry and colours of guests and hall.
- Wording of commentator captions and rank titles (affectionate tone).
- Invented guest name lists (Finnish first + last names).
