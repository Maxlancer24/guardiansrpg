# Public quick battles

The home page offers Jessie, Zoe and Garrick, each linking directly to
`/duel/?hero=<id>` (or `/es/duel/`). The guided combat lesson remains available
separately. No account, inventory, rewards or connected battle API is required.

Each new battle chooses among twelve current Hunt enemies, excluding the last
opponent when alternatives exist. Only the chosen hero and enemy assets load.
Enemies use their original idle/hurt/attack strips and regional background, but
share the demonstration's bounded stats; this is not a recreation of Hunt levels.
The existing three protagonist abilities and combat animation timelines remain.
The duel's dodge curve follows the current base AGI dodge rule separately from
critical chance. It does not change the shared practice or team-battle engines.

Enemy atlases face left. Their manifest defines frame cells, foot anchors and
attack timing. The animation adapts the attack impact to the duel timeline without
recalculating damage. The ranged Mist Wisp remains stationary. Defeat uses the
existing hurt pose with a fade, because these Hunt packs have no death atlas.

`enemies.js` contains public artwork metadata; `asset-map.js` redirects the 58
existing protagonist PNGs to WebP derivatives. Dimensions and alpha were checked
pixel-for-pixel. Original sources were not modified. Provenance and SHA256 hashes
are in `assets/quick-duel-20261203/sources.json` and `heroes/sources.json`.

Run `node scripts/check-quick-duel.cjs` for both languages and 1440/390/320px,
all twelve enemy packs, the three hero selections, battle resolution, replay,
asset-error retry, and absence of account/feedback POSTs during ordinary play.
Feedback and usage statistics retain their existing explicit opt-in controls.

`node scripts/build-static.cjs --home-only` regenerates just the two homepage
documents. It preserves independent edits to other generated guide pages.
