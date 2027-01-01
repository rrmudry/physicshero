# PhysicsHero.net

Interactive physics simulations, computational models, and educational tools.

Hosted live at: **[physicshero.net](https://physicshero.net)**

---

## 🔬 About

This repository hosts sanitized, public-ready web applications and interactive simulations adapted from classroom physics curriculum originally developed by **R. Mudry** (`rrmudry/rrmudry.github.io`).

All student records, course-specific grading materials, and internal resources have been removed to create a clean, accessible showcase for learners, educators, and physics enthusiasts.

## 🚀 Structure

- `index.html` - Main portal landing page and simulation catalog
- `CNAME` - Custom domain configuration for GitHub Pages (`physicshero.net`)
- `.nojekyll` - Ensures direct static asset serving without Jekyll interference
- `css/` - Styling for the homepage and worksheets page (the labs carry their own)
- `js/` - Homepage scripts: `coaster.js` (hero roller coaster), `toys.js` (one small experiment per topic), `site.js` (search, filters, topic rail)
- `share.jpg` - Picture shown when the site is linked in Google Classroom, chats, and social posts

To add a lab to the homepage, copy an `<article class="card">` into its topic in `index.html` and give the lab folder a 1280×720 `thumbnail.webp`
- `worksheets/` - Printable worksheet PDFs, served at physicshero.net/worksheets/. To add one, put the PDF and a `.webp` picture of page 1 in the folder, then copy a card in its `index.html`. Never post answer keys
- `sound-wave-lab/` - Sound Wave Studio (tuning fork sinusoidal modeling lab), served at physicshero.net/sound-wave-lab/
- `filamech-distance-lab/` - Filamech Lab (distance vs. displacement in 1D and 2D with articulated 3D Filamech robots, CAD measuring tools, and neural-voice guidance; built with open-source [Filamech](https://github.com/daniloc/filamech) models and motion controller), served at physicshero.net/filamech-distance-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js filamech-distance-lab --public ../physicshero`
- `filamech-distance-lab/` - Filamech Lab (distance vs. displacement in 1D and 2D with articulated 3D Filamech robots, CAD measuring tools, and neural-voice guidance; built with open-source [Filamech](https://github.com/daniloc/filamech) models and motion controller), served at physicshero.net/filamech-distance-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js filamech-distance-lab --public ../physicshero`
- `truck-stop-lab/` - Truck Stop Lab (momentum and stopping time, 3D truck, graphing, and mastery check), served at physicshero.net/truck-stop-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js truck-stop-lab --public ../physicshero`
- `rocket-cart-lab/` - Rocket Cart Lab (impulse and momentum, open lab and guided lab), served at physicshero.net/rocket-cart-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js rocket-cart-lab --public ../physicshero`
- `castle-crash-lab/` - Castle Crash Lab (impulse and crash forces, open lab and guided lab), served at physicshero.net/castle-crash-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js castle-crash-lab --public ../physicshero`
- `ke-crash-lab/` - Kinetic Energy Crash Lab (kinetic energy, open lab and guided lab), served at physicshero.net/ke-crash-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/ke_crash_lab --public ../physicshero`
- `coaster-energy-studio/` - Roller Coaster Energy Lab (conservation of energy and friction, open lab and guided lab), served at physicshero.net/coaster-energy-studio/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/coaster_energy_studio --public ../physicshero`
- `coaster-maker/` - Coaster Forge 3D (roller coaster design game: six contracts and free build), served at physicshero.net/coaster-maker/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js coaster-maker --public ../physicshero`
- `tradeoff-lab/` - Pulleys and Ramps Lab (open lab and guided lab), served at physicshero.net/tradeoff-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/tradeoff_lab --public ../physicshero`
- `work-studio/` - Mechanical Work Studio (open lab and guided lab), served at physicshero.net/work-studio/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/work_studio --public ../physicshero`
- `pe-studio/` - Gravitational Potential Energy Studio (open lab and guided lab), served at physicshero.net/pe-studio/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/pe_studio --public ../physicshero`
- `car-horsepower-lab/` - Cars & Horsepower (open lab and guided lab), served at physicshero.net/car-horsepower-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/car_horsepower_lab --public ../physicshero`
- `pe-practice/` - Potential Energy Practice (guided practice), served at physicshero.net/pe-practice/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/pe_practice --public ../physicshero`
- `machines-practice/` - Work & Simple Machines Practice (guided practice), served at physicshero.net/machines-practice/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/machines_practice --public ../physicshero`
- `hookes-law-lab/` - Rubber Band Stretch Lab (open and guided lab), served at physicshero.net/hookes-law-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/hookes_law_lab --public ../physicshero`
- `jumpeez-lab/` - Jumpeez Pop-Up Energy Challenge (open and guided lab), served at physicshero.net/jumpeez-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/jumpeez_lab --public ../physicshero`
- `staircase-power-lab/` - Staircase Power Lab (open and guided lab), served at physicshero.net/staircase-power-lab/. This page is built from `rrmudry/rrmudry.github.io`, so don't edit it here. In that repository, run `node scripts/inline-studio.js Unit_3/staircase_power_lab --public ../physicshero`

## License

PhysicsHero uses a split license to keep both software and teaching materials openly reusable:

- **Source code (`HTML`, `CSS`, `JS`)**: [MIT License](LICENSE)
- **Worksheets, curriculum & original artwork**: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (see [LICENSE-CONTENT.md](LICENSE-CONTENT.md))
- **Third-party assets** retain their respective upstream licenses (see **Open-Source Credits** below).

## Open-Source Credits

- **[Filamech](https://github.com/daniloc/filamech)** ([printmytoy.app](https://printmytoy.app)) — © 2026 [Danilo Campos](https://pandora.associates). Used in `filamech-distance-lab/`:
  - 3D robot models and designs (`glb/*.glb`): [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)
  - Humanoid motion controller (`motion.js`): [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) (see `filamech-distance-lab/LICENSE-APACHE-2.0.txt` and `filamech-distance-lab/ATTRIBUTION.md`)

## 🛠️ Local Development

Simply open `index.html` in any modern web browser or serve locally using any static web server:

```bash
# Python 3
python -m http.server 8000

# or Node.js / npx
npx serve .
```
