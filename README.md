# Monster World

Eigenständiges 2D-Pixelart-Kreaturenabenteuer — erster spielbarer Browser-Prototyp (0.1).

[Spiel öffnen (GitHub Pages, sobald aktiviert)](https://ibaked161.github.io/monster-world/)

## Spielen
- Auf eine begehbare Stelle tippen oder klicken: Der Held findet per A* einen Weg.
- Karte öffnen, Umgebung erkunden, über den Silberfluss laufen.
- Der Dorf-Knopf schickt den Helden zurück nach Sonnenruh.
- Die letzte erreichte Position wird lokal im Browser gespeichert.

## Technik
- HTML5 Canvas, Vanilla JavaScript, keine externen Abhängigkeiten.
- 256 × 256 Tiles, deterministisch aus Weltkoordinaten, 32 × 32 Tiles pro gerendertem Chunk, begrenzter Chunk-Cache.
- Kamera, Kollision, Tiefensortierung und mobile Touch-Steuerung.
- Eigene prozedural gezeichnete Pixelgrafiken.

Lokal: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.
Tests: `node tests/world.test.cjs`.

## Roadmap
- Eigene hochwertige Tilesets und Charakteranimationen
- Kreaturen entdecken, sammeln und trainieren
- NPCs, Dialoge, Quests und Inventar
- Weitere Regionen und persistenter Weltzustand
- Native mobile Verpackung und später Multiplayer

Dies ist ein technischer Singleplayer-Prototyp, keine fertige App. Die Karte ist endlich; native App-Store-Builds und Multiplayer sind noch nicht umgesetzt.
