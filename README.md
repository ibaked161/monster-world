# Monster World

Eigenständiges 2D-Pixelart-Monsterabenteuer für den Browser, optimiert fürs Handy im Hochformat.
Aktueller Stand: **Prototyp 0.6** mit 31 Monsterarten und einer endlosen, prozedural erzeugten Welt.

**[▶ Jetzt spielen](https://ibaked161.github.io/monster-world/)**

## Spielen

- **Held erstellen:** Zu Beginn gibst du deinen Namen ein und wählst, ob du als Mann oder Frau spielst. Der Name gilt auch für die Online-Rangliste: Jeder Name ist nur einmal vergeben, Schimpfwörter sind gesperrt, und er kann später nicht mehr geändert werden.
- **Bewegen:** Auf eine Stelle tippen oder klicken, der Held läuft per A*-Wegfindung dorthin. Pfeiltasten gehen auch.
- **Kämpfen und Fangen:** Wilde Monster antippen. Mit Attacken schwächen und dann mit Fangsteinen oder Supersteinen fangen. Siege bringen Taler und Erfahrung.
- **Team-Menü:** Team (bis zu 6 Monster plus Reserve), Tasche und Aufgaben.
- **Handy:** Der Held hat ein Handy mit vier Apps:
  - **Karte** mit Zoom und bekannten Orten. Per Tippen auf die Karte setzt du einen Wegpunkt (auf ein Dorf oder eine Stadt getippt, wird der Ort zum Ziel). Im Spiel zeigt dann ein roter Pfeil am Helden Richtung und Entfernung; am Ziel steht eine Markierung.
  - **Bestiarium** mit Infos zu allen Monstern, gegen die du gekämpft oder die du gefangen hast: Werte, Typen, Attacke, Entwicklung, Lebensraum, Anzahl bekämpft, besiegt und gefangen. Alle anderen erscheinen als „???“.
  - **Nachrichten** von Ruben zu den Aufgaben und von anderen Dorfbewohnern bei besonderen Erfolgen.
  - **Online-Rangliste** mit allen Spielerinnen und Spielern: gefangene Monster, Kämpfe und Arten, dein eigener Platz und deine Statistik.
- **Entwicklungen:** Starter und einige wilde Monster entwickeln sich ab einem bestimmten Level und lernen dabei eine dritte Attacke.
- **Dörfer:** In jedem Heilhaus wird das Team kostenlos geheilt, im Laden gibt es Tränke, Beleber und Fangsteine. Der Knopf „✚ Heilen“ führt zum nächsten Heilhaus. Jeder Heiler, bei dem du schon warst, wird zum Reiseziel: Von jedem Heiler aus kannst du dich zu allen bekannten Heilhäusern teleportieren.
- **Aufgaben:** Ältester Ruben in Sonnenruh vergibt eine Aufgabenkette, unter anderem einen Bosskampf gegen den Schattenflaum, einen Monsterdex-Auftrag, Reisen in fremde Orte und Höhlenerkundung.
- **Speichern:** Spielstand und Position werden automatisch lokal im Browser gespeichert.

## Die Welt

- **Startgebiet Sonnenruh:** handgebaute Karte mit Silberfluss, Mooswald, Südwald, Ostweiden, dem verschneiten Frosthang und der heißen Glutsenke.
- **Endlose Welt drumherum:** Sie wird beim Laufen erzeugt und ist für denselben Ort immer gleich.
  - 10 Biome: Wiese, Wald, Tannenwald, Schneefeld, Wüste, Vulkanland, Sumpf, Blütenwiese, Bergland und Seen. Im Norden wird es kälter, im Süden heißer.
  - Dörfer und Städte mit eigenen Namen, Heilhaus, Laden und Bewohnern. Straßen verbinden sie miteinander und mit Sonnenruh.
  - Berge mit Höhlen: Drinnen gibt es Kristalle, Höhlenmonster und eine Schatztruhe.
  - Wilde Monster werden mit der Entfernung zu Sonnenruh stärker (bis Level 70) und sind dann öfter schon entwickelt.

## Monster

31 Arten in 8 Typen: Natur, Feuer, Wasser, Insekt, Stein, Luft, Elektro und Eis. Jeder Typ ist gegen bestimmte andere Typen stark oder schwach. Jedes Biom hat eigene Monster, und wilde Starter sind sehr selten.

## Technik

- HTML5 Canvas und Vanilla JavaScript, keine externen Abhängigkeiten, kein Build-Schritt.
- `src/world.js`: Welt und Wegfindung. Value-Noise für Höhe, Feuchte und Temperatur, Siedlungen und Straßen in einem 64er-Raster, Höhlen in einem eigenen Koordinatenbereich, Cache für bereits berechnete Kacheln.
- `src/monsters.js`: Monsterarten, Typentabelle, Kampf, Fangen, Entwicklung, Laden, Gegenstände, Aufgaben und Spielstand.
- `src/monster-ui.js`: Dialoge, Kampfbildschirm mit Effekten, Team-Menü, Monsterdex und Laden.
- `src/online.js`: Online-Rangliste über Supabase (Namensprüfung, Werte melden, Bestenliste). Die Datenbank-Funktionen stehen in `supabase/rangliste.sql`; die Tabelle ist nur über diese geprüften Funktionen erreichbar.
- `src/phone.js`: das Handy mit Karte, Bestiarium, Nachrichten und Rangliste.
- `src/game.js`: Rendering in 32 × 32-Kachel-Chunks, Kamera, Tiefensortierung, Wetter, Minikarte und Touch-Steuerung.
- Monstergrafiken liegen in `assets/monsters/`. Die neuen Arten wurden mit Canvas gezeichnet, die Entwicklungsformen sind teils umgefärbte Varianten.

Lokal starten: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen.
Tests: `for t in tests/*.cjs; do node $t; done`

## Roadmap

- Eigene, hochwertige Grafiken für alle Entwicklungsstufen und neuen Arten
- Hochwertige Tilesets und mehr Charakteranimationen
- Mehr Aufgaben, Arenen oder Trainerkämpfe in den Städten
- Native mobile Verpackung, später Multiplayer

Dies ist ein Singleplayer-Prototyp und keine fertige App.
