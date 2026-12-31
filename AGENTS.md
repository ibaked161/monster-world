# Weedmon: asset quality standard

## New Weedmons
- For every new Weedmon, evolution and redraw, use the eight original mythical Weedmons in `assets/monster-hd/hd-126.webp` as the minimum visual benchmark. Make individual illustrations or a single family of at most six forms in a 3×2 sheet at 1536×1024 or larger. Give even the base form distinct anatomy, eyes, highlights and material details. Redraw any under-detailed form from the original design. Never upscale a low-detail sprite to meet the benchmark.
- Compare the packed sprites at 192×192 and 96×96 against the reference before shipping. Check stage order, silhouettes, texture, clean transparency, and unclipped extremities.
- Every new species and every evolution form must have an individually designed, detailed 192×192 combat/detail sprite from the start. Do not introduce new species with only a low-resolution placeholder, generic template, or a simple enlarged 96px sprite.
- Match the established original Weedmon art direction: expressive fantasy creatures, distinct silhouettes and anatomy that fit the species' type, crisp pixel-art clusters, carefully shaded materials, coherent color palettes, and consistent evolutionary families. Keep the whole creature visible on a transparent background with clean edges; no magenta key-color fringe or baked background. Review sprites at their actual in-game size before adding them.
- Use the high-quality source art to derive lightweight world/list sprites. Keep those existing low-resolution paths for mobile performance, including riding, flight and swimming.
- Store detail art in 960×960 lossless WebP sheets (5×5 cells of 192×192). Register every new species in both `assets/monster-hd/manifest.json` and `src/monster-art.js`, update the manifest's `newArtCount`, and bump the monster-art script's cache version in `index.html`. Use a new sheet number instead of overwriting already published sheets.
- The manifest's `legacyPendingIds` is the frozen list of older species still awaiting HD restoration. Never add a newly created species to it. When restoring older art, remove its ID from that list and increment `restoredCount`. Preserve species IDs, types, evolution links, statistics and existing save compatibility.
- Run `node tests/monster-hd.test.cjs` and `node tests/game.test.cjs` and visually check the actual packed art before publishing. The HD test requires every species to have HD art unless it is on the legacy pending list. Do not bypass this check.

## Begriffe im Spiel

- Seltene Farbvarianten heißen im Spiel **Holo / Holos** (nicht Shiny oder schillernd). Im Code bleibt das Feld `shiny`.
- Monster heißen im Spiel **Weedmons** (kurz Mons).

## Neue Arten und Tauschen

- Jede neue Art muss auch in der Supabase-Tabelle `public.mw_species` stehen, sonst lehnt der Server Tausch-Angebote mit „Ungültiges Monster“ ab. Eine SQL-Datei unter `supabase/` anzulegen reicht nicht: sie muss auch ausgeführt werden.

- Neue CSS-Dateien im Hauptordner werden vom Pages-Workflow über `*.css` mitkopiert; andere neue Dateien im Hauptordner müssen in `.github/workflows/sonnenruh.yml` ergänzt werden, sonst fehlen sie online.
- Nach Änderungen an `cards.css` ebenfalls `python3 tools/gen-themes.py` ausführen (Kneipe übernimmt das Handy-Theme).
