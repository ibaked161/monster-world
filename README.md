# Monster World

Eigenständiges 2D-Pixelart-Kreaturenabenteuer — spielbarer Browser-Prototyp (0.3).

[Spiel öffnen (GitHub Pages, sobald aktiviert)](https://ibaked161.github.io/monster-world/)

## Spielen
- Auf eine begehbare Stelle tippen oder klicken: Der Held findet per A* einen Weg.
- Karte öffnen, Umgebung erkunden, über den Silberfluss laufen.
- Der Heilen-Knopf schickt den Helden ins Heilhaus von Sonnenruh.
- Dorfbewohner antippen: Ruben vergibt Aufgaben, Lina heilt, Mira verkauft Gegenstände, Tom und Jost geben Tipps.
- Wilde Monster antippen, kämpfen, mit Fangsteinen fangen; Siege bringen Taler und EP.
- Starter und einige wilde Monster entwickeln sich; das Team-Menü enthält Tasche, Monsterdex und Aufgaben.
- Aufgabenkette mit Bosskampf gegen den Schattenflaum im Mooswald.
- Die letzte erreichte Position wird lokal im Browser gespeichert.

## Technik
- HTML5 Canvas, Vanilla JavaScript, keine externen Abhängigkeiten.
- 256 × 256 Tiles, deterministisch aus Weltkoordinaten, 32 × 32 Tiles pro gerendertem Chunk, begrenzter Chunk-Cache.
- Kamera, Kollision, Tiefensortierung und mobile Touch-Steuerung.
- Eigene prozedural gezeichnete Pixelgrafiken.

Lokal: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.
Tests: `for t in tests/*.cjs; do node $t; done`.

## Roadmap
- Eigene hochwertige Tilesets und Charakteranimationen
- Eigene Grafiken für die Entwicklungsstufen (bisher umgefärbte Platzhalter)
- Weitere Aufgaben und Regionen
- Weitere Regionen und persistenter Weltzustand
- Native mobile Verpackung und später Multiplayer

Dies ist ein technischer Singleplayer-Prototyp, keine fertige App. Die Karte ist endlich; native App-Store-Builds und Multiplayer sind noch nicht umgesetzt.
