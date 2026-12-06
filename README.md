# Stance

Snowboard binding angles and stance width, shown on a 3D board.

Pick your lead foot (regular or goofy), riding style and height. The page sets starting angles, rotates the bindings on the board and suggests a stance width. Fine-tune in 3° steps.

![Stance on desktop](screenshots/desktop-regular-allmountain.png)

## Presets

| Style | Front | Back |
|---|---|---|
| All-mountain | +15° | −6° |
| Park | +15° | −15° |
| Freeride | +18° | 0° |

Stance width ≈ 31% of rider height, +1.5 cm for park, −1 cm for freeride. Always check your board's reference stance.

Sources: [Burton](https://www.burton.com/en-us/blogs/the-burton-blog/snowboard-stance-angles), [Red Bull](https://www.redbull.com/us-en/how-to-adjust-snowboard-bindings-and-angles), [Jones](https://www.jonessnowboards.com/pages/a-guide-on-how-to-find-your-snowboard-riding-stance), [Decathlon](https://www.decathlon.co.uk/p/men-s-snowboard-bindings-on-off-piste-snb-100-white/_/R-p-339299).

## Built with

React, React Three Fiber, Motion. The board is generated in code; the binding model was generated with Magnific and baked to two-tone vertex colors. Works offline after the first visit.

```bash
npm install
npm run dev
```
