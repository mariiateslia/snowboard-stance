# Stance

Snowboard binding angles and stance width, shown on a 3D board.

Pick your lead foot (regular or goofy), riding style, level, an optional focus (switch, spins, rails, carving, powder) and your height. The page sets starting angles, turns the bindings on the board, suggests a stance width (and a setback for powder) and explains why. Drag the board to look at it from any side. Fine-tune in 3° steps.

![Stance on desktop](screenshots/desktop-regular-allmountain.png)
![The board turned by dragging](screenshots/desktop-rotated.png)

## Presets (front / back)

| Style | Beginner | Intermediate | Advanced |
|---|---|---|---|
| All-mountain | +15° / −3° | +15° / −6° | +18° / −9° |
| Park | +12° / −12° | +15° / −15° | +18° / −18° |
| Freeride | +15° / 0° | +18° / 0° | +21° / +6° |

Focus adjusts these: riding switch mirrors the angles, spins and jumps open the back foot, rails and butters use a wide mirrored duck and a wider stance, carving turns both feet forward (up to +27° / +12°), powder uses a forward stance and sets the bindings back 2–4 cm.

Stance width ≈ 31% of rider height, +1.5 cm for park, −1 cm for freeride. Always check your board's reference stance.

Sources: [Burton](https://www.burton.com/en-us/blogs/the-burton-blog/how-to-set-up-a-snowboard) (setup), [Burton](https://www.burton.com/en-us/blogs/the-burton-blog/snowboard-stance-angles), [Red Bull](https://www.redbull.com/us-en/how-to-adjust-snowboard-bindings-and-angles), [Jones](https://www.jonessnowboards.com/pages/a-guide-on-how-to-find-your-snowboard-riding-stance), [Decathlon](https://www.decathlon.co.uk/p/men-s-snowboard-bindings-on-off-piste-snb-100-white/_/R-p-339299), [Snowboarding Profiles](https://snowboardingprofiles.com/what-are-the-best-snowboard-binding-angles-for-beginners).

## Built with

React, React Three Fiber, Motion. The board is generated in code; the binding model was generated with Magnific and baked to two-tone vertex colors. Works offline after the first visit.

```bash
npm install
npm run dev
```
