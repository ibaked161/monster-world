/* Original creatures, battle rules, economy, quests, persistent roster and deterministic wild encounters. */
(function(root){
'use strict';
const Frontiers=root.MWFrontiers||(typeof require==='function'?require('./world-frontiers.js'):null);
const Legends=root.MWLegends||(typeof require==='function'?require('./world-legends.js'):null);
const Shadow=root.MWShadowCity||(typeof require==='function'?require('./world-shadow.js'):null);
const ITEM_MAX=420; // Höchstanzahl je Gegenstand/Fangstein
const SPECIES = {
 leafenn:{name:'Laubfenn',type:'Natur',hp:6,attack:5,defense:3,starter:true,move:'Blatthieb',power:13,evolve:{into:'hainfenn',level:9},dex:'Versteckt sich gern in hohem Laub und wedelt mit seinem Blätterschweif.'},
 glutling:{name:'Glutling',type:'Feuer',hp:3,attack:7,defense:2,starter:true,move:'Funkenstoß',power:14,evolve:{into:'glutdrak',level:9},dex:'Die Flamme an seiner Schwanzspitze verrät, wie es sich gerade fühlt.'},
 blubbi:{name:'Blubbi',type:'Wasser',hp:8,attack:4,defense:4,starter:true,move:'Wasserschlag',power:12,evolve:{into:'blubbon',level:9},dex:'Pustet zur Begrüßung schimmernde Blasen in die Luft.'},
 honigwirr:{name:'Honigwirr',type:'Insekt',hp:2,attack:5,defense:2,move:'Nadelblitz',power:11,evolve:{into:'honigfuerstin',level:11},dex:'Summt fröhlich zwischen den Blumen rund um Sonnenruh.'},
 pilzknirps:{name:'Pilzknirps',type:'Natur',hp:7,attack:3,defense:4,move:'Sporenstoß',power:11,evolve:{into:'pilzmeister',level:11},dex:'Tut gern so, als wäre es ein ganz gewöhnlicher Pilz.'},
 mooskrabb:{name:'Mooskrabb',type:'Stein',hp:8,attack:4,defense:6,move:'Steinwurf',power:12,dex:'Auf seinem Panzer wächst Moos, das es sorgfältig pflegt.'},
 daemmerflaum:{name:'Dämmerflaum',type:'Luft',hp:4,attack:6,defense:2,move:'Windstoß',power:13,dex:'Wird erst in der Abenddämmerung so richtig munter.'},
 minzhopp:{name:'Minzhopp',type:'Natur',hp:4,attack:5,defense:3,move:'Rankensprung',power:12,dex:'Riecht nach frischer Minze und springt höher als ein Zaun.'},
 hainfenn:{name:'Hainfenn',type:'Natur',hp:8,attack:7,defense:5,move:'Hainsturm',power:17,from:'leafenn',dex:'Trägt eine Krone aus Gold, die ihm der alte Wald geschenkt haben soll.'},
 glutdrak:{name:'Glutdrak',type:'Feuer',hp:5,attack:9,defense:4,move:'Glutwelle',power:18,from:'glutling',dex:'Sein Rückenkamm lodert so hell, dass er nachts den Weg leuchtet.'},
 blubbon:{name:'Blubbon',type:'Wasser',hp:10,attack:6,defense:6,move:'Flutwelle',power:16,from:'blubbi',dex:'Herrscht über die Blasen des Silberflusses mit ruhiger Würde.'},
 pilzmeister:{name:'Pilzmeister',type:'Natur',hp:9,attack:5,defense:6,move:'Sporenwolke',power:15,from:'pilzknirps',dex:'Kennt jeden Pilz im Südwald beim Namen.'},
 honigfuerstin:{name:'Honigfürstin',type:'Insekt',hp:5,attack:7,defense:4,move:'Goldstich',power:15,from:'honigwirr',dex:'Ihr Honig gilt in Sonnenruh als das Beste, was es gibt.'},
 zitterigel:{name:'Zitterigel',type:'Elektro',hp:4,attack:6,defense:3,move:'Funkenstachel',power:13,evolve:{into:'donnerigel',level:12},dex:'Seine Stacheln knistern, wenn man es streichelt. Es mag das trotzdem.'},
 donnerigel:{name:'Donnerigel',type:'Elektro',hp:6,attack:9,defense:5,move:'Donnerrolle',power:18,from:'zitterigel',dex:'Rollt sich bei Gewitter zusammen und lädt seine Stacheln mit Blitzen auf.'},
 flockenrobbe:{name:'Flockenrobbe',type:'Eis',hp:8,attack:4,defense:4,move:'Schneeball',power:12,evolve:{into:'gletscherrobbe',level:13},dex:'Rutscht auf dem Bauch über verschneite Hänge und quiekt dabei vor Freude.'},
 gletscherrobbe:{name:'Gletscherrobbe',type:'Eis',hp:11,attack:7,defense:6,move:'Eiszahn',power:17,from:'flockenrobbe',dex:'Seine Eiszacken schmelzen nie, nicht einmal im Hochsommer.'},
 kieselkatz:{name:'Kieselkatz',type:'Stein',hp:5,attack:6,defense:5,move:'Kieselkralle',power:13,dex:'Sammelt glatte Steine und legt sie sich als Panzer auf den Rücken.'},
 wolkenschaf:{name:'Wolkenschaf',type:'Luft',hp:7,attack:3,defense:5,move:'Wattewirbel',power:12,dex:'Seine Wolle ist so leicht, dass es an windigen Tagen davonschwebt.'},
 teichkroet:{name:'Teichkröt',type:'Wasser',hp:7,attack:5,defense:4,move:'Zungenpeitsche',power:13,dex:'Trägt ein Seerosenblatt als Hut und quakt bei Regen besonders laut.'},
 rankennatter:{name:'Rankennatter',type:'Natur',hp:5,attack:7,defense:3,move:'Rankenbiss',power:14,dex:'Tarnt sich als Ranke und wartet geduldig zwischen den Büschen.'},
 glutferkel:{name:'Glutferkel',type:'Feuer',hp:6,attack:5,defense:3,move:'Glutschnaube',power:13,evolve:{into:'glutkeiler',level:12},dex:'Wühlt in heißer Asche nach Leckereien. Riecht immer nach Lagerfeuer.'},
 glutkeiler:{name:'Glutkeiler',type:'Feuer',hp:9,attack:9,defense:5,move:'Flammenstoß',power:18,from:'glutferkel',dex:'Seine flammende Mähne lodert umso heller, je wütender er ist.'},
 raureiffuchs:{name:'Raureiffuchs',type:'Eis',hp:4,attack:7,defense:3,move:'Frostbiss',power:15,dex:'Wo er durch den Schnee läuft, bleiben glitzernde Raureif-Spuren zurück.'},
 sturmfalke:{name:'Sturmfalke',type:'Luft',hp:4,attack:8,defense:3,move:'Sturzflug',power:15,dex:'Jagt im Sturm und lässt sich von starken Böen weit nach oben tragen.'},
 hornkaefer:{name:'Hornkäfer',type:'Insekt',hp:6,attack:6,defense:6,move:'Hornstoß',power:14,dex:'Sein goldenes Horn ist härter als Stein. Er trägt es mit Stolz.'},
 felsbrock:{name:'Felsbrock',type:'Stein',hp:10,attack:5,defense:8,move:'Felsklotz',power:14,dex:'Schläft oft tagelang. Auf seinem Kopf sprießt dann ein kleiner Keimling.'},
 schleimschneck:{name:'Schleimschneck',type:'Wasser',hp:9,attack:3,defense:6,move:'Schleimspritzer',power:11,dex:'Hinterlässt eine glänzende Spur, die im Mondlicht schimmert.'},
 glimmraupe:{name:'Glimmraupe',type:'Insekt',hp:5,attack:4,defense:3,move:'Glimmfaden',power:11,evolve:{into:'funkenfalter',level:10},dex:'Ihre Fühler leuchten nachts wie zwei kleine Laternen.'},
 funkenfalter:{name:'Funkenfalter',type:'Elektro',hp:6,attack:8,defense:4,move:'Funkenstaub',power:17,from:'glimmraupe',dex:'Verstreut beim Flattern knisternde Funken. Ein seltener Anblick!'},
 schattling:{name:'Schattling',type:'Luft',hp:6,attack:6,defense:4,move:'Schattenhusch',power:14,night:true,dex:'Taucht nur nachts auf und kichert leise, wenn es Wanderer erschreckt.'},
 mondflatter:{name:'Mondflatter',type:'Luft',hp:4,attack:7,defense:3,move:'Mondsturz',power:15,night:true,dex:'Schläft tagsüber kopfüber in Höhlen und jagt im Mondlicht nach Motten.'},
 flossling:{name:'Flossling',type:'Wasser',hp:5,attack:5,defense:3,move:'Flossenschlag',power:12,evolve:{into:'wellenhai',level:14},dex:'Springt bei Sonnenschein aus dem Wasser, um Luftblasen zu fangen.'},
 wellenhai:{name:'Wellenhai',type:'Wasser',hp:9,attack:9,defense:5,move:'Haizahn',power:19,from:'flossling',dex:'Zieht pfeilschnell durch Seen und Flüsse. Sein Grinsen sieht gefährlicher aus, als er ist.'},
 pingeis:{name:'Pingeis',type:'Eis',hp:7,attack:4,defense:5,move:'Eisrutscher',power:12,evolve:{into:'kaiserpingeis',level:15},dex:'Watschelt tapsig über das Eis und rutscht am liebsten auf dem Bauch.'},
 kaiserpingeis:{name:'Kaiserpingeis',type:'Eis',hp:11,attack:7,defense:7,move:'Kaiserfrost',power:18,from:'pingeis',dex:'Trägt eine Krone aus ewigem Eis und führt ganze Kolonien an.'},
 kaktling:{name:'Kaktling',type:'Natur',hp:7,attack:5,defense:6,move:'Stachelregen',power:13,dex:'Speichert Wasser für Wochen. Seine Blüte öffnet sich nur bei Vollmond.'},
 sandskorp:{name:'Sandskorp',type:'Insekt',hp:5,attack:7,defense:5,move:'Stachelhieb',power:14,dex:'Gräbt sich tagsüber in heißen Sand ein und lauert auf Beute.'},
 sumpflurch:{name:'Sumpflurch',type:'Wasser',hp:8,attack:4,defense:4,move:'Schlammspritzer',power:12,dex:'Lächelt immer. Niemand weiß genau, warum.'},
 eichhorni:{name:'Eichhorni',type:'Natur',hp:4,attack:6,defense:3,move:'Eichelwurf',power:12,dex:'Versteckt Eicheln im ganzen Wald und vergisst die Hälfte davon.'},
 rindenbaer:{name:'Rindenbär',type:'Natur',hp:11,attack:8,defense:6,move:'Rindenprankenschlag',power:17,dex:'Auf seinem Kopf wächst ein kleiner Baum. Er schläft im Winter unter dem Laub.'},
 felsbock:{name:'Felsbock',type:'Stein',hp:7,attack:7,defense:6,move:'Hornramme',power:15,dex:'Klettert sicher über die steilsten Felsen und stößt gern mit dem Kopf.'},
 maulwurz:{name:'Maulwurz',type:'Stein',hp:7,attack:6,defense:5,move:'Grabkralle',power:13,dex:'Trägt eine kleine Grubenlampe auf dem Kopf und kennt jeden Tunnel.'},
 irrlicht:{name:'Irrlicht',type:'Feuer',hp:4,attack:7,defense:3,move:'Geisterflamme',power:15,night:true,dex:'Ein kühles, blaues Licht, das Wanderer nachts in die Irre führt.'},
 magmolch:{name:'Magmolch',type:'Feuer',hp:6,attack:6,defense:5,move:'Magmaspritzer',power:14,dex:'Badet in Lava und glüht danach stundenlang nach.'},
 sturmling:{name:'Sturmling',type:'Elektro',hp:5,attack:7,defense:4,move:'Wolkenblitz',power:15,dex:'Eine kleine Gewitterwolke mit schlechter Laune. Bei Sturm ist es am glücklichsten.'},
 kristallis:{name:'Kristallis',type:'Eis',hp:8,attack:5,defense:8,move:'Kristallsplitter',power:14,dex:'Wächst langsam in tiefen Höhlen. Sein Inneres glitzert wie ein Sternenhimmel.'},
 florelle:{name:'Florelle',type:'Natur',hp:5,attack:5,defense:4,move:'Blütenstaub',power:13,dex:'Schwebt über Blumenwiesen und bestäubt jede Blüte, die sie findet.'},
 laternfisch:{name:'Laternfisch',type:'Wasser',hp:8,attack:7,defense:5,move:'Tiefenlicht',power:16,fishOnly:true,dex:'Lebt tief unten in Seen. Nur wer geduldig angelt, bekommt ihn je zu Gesicht.'},
 schattenflaum:{name:'Schattenflaum',type:'Luft',hp:9,attack:8,defense:5,move:'Schattenböe',power:16,boss:true,dex:'Ein uraltes Wesen, das den Mooswald in Dunkelheit hüllte.'},
 knospling:{"name":"Knospling","type":"Natur","hp":5,"attack":5,"defense":4,"move":"Knospenhieb","power":12,"dex":"Versteckt sich als Knospe zwischen jungen Pflanzen.","evolve":{"into":"rosenwacht","level":10}},
 rosenwacht:{"name":"Rosenwacht","type":"Natur","hp":9,"attack":8,"defense":7,"move":"Dornenlanze","power":17,"dex":"Bewacht junge Pflanzen mit seinem geflochtenen Dornenschild.","from":"knospling"},
 kleeotter:{"name":"Kleeotter","type":"Natur","hp":7,"attack":5,"defense":3,"move":"Kleeschlag","power":14,"dex":"Bringt angeblich Glück, wenn es am Ufer spielt.","evolve":{"into":"kleehain","level":12}},
 kleehain:{"name":"Kleehain","type":"Natur","hp":8,"attack":8,"defense":6,"move":"Hainwoge","power":16,"dex":"Lässt auf seinen Wegen ganze Kleefelder entstehen.","from":"kleeotter"},
 zapfenzwerg:{"name":"Zapfenzwerg","type":"Natur","hp":6,"attack":5,"defense":5,"move":"Zapfenwurf","power":13,"dex":"Sammelt Zapfen als Vorrat für lange Winter.","evolve":{"into":"tannengroll","level":14}},
 tannengroll:{"name":"Tannengroll","type":"Natur","hp":10,"attack":8,"defense":5,"move":"Wurzelramme","power":18,"dex":"Verteidigt alte Tannen mit seinen kräftigen Wurzelarmen.","from":"zapfenzwerg"},
 orchidechse:{"name":"Orchidechse","type":"Natur","hp":5,"attack":5,"defense":4,"move":"Blütenzunge","power":12,"dex":"Tarnt sich zwischen bunten Blüten."},
 birkengeist:{"name":"Birkengeist","type":"Natur","hp":6,"attack":6,"defense":5,"move":"Rindenwirbel","power":13,"dex":"Hinterlässt leise klingende Blätter im Birkenwald."},
 beerenmops:{"name":"Beerenmops","type":"Natur","hp":7,"attack":5,"defense":3,"move":"Beerensalve","power":14,"dex":"Nascht gern an reifen Beeren."},
 farnwiesel:{"name":"Farnwiesel","type":"Natur","hp":5,"attack":6,"defense":4,"move":"Farnhieb","power":12,"dex":"Schlüpft lautlos durch dichtes Farnkraut."},
 aschefloh:{"name":"Aschefloh","type":"Feuer","hp":4,"attack":7,"defense":3,"move":"Aschefunke","power":12,"dex":"Hüpft zwischen warmen Lavasteinen.","evolve":{"into":"ascheklaue","level":11}},
 ascheklaue:{"name":"Ascheklaue","type":"Feuer","hp":8,"attack":10,"defense":6,"move":"Glutkrallen","power":17,"dex":"Seine Klauen glühen selbst in kalter Asche.","from":"aschefloh"},
 funkenmarder:{"name":"Funkenmarder","type":"Feuer","hp":6,"attack":7,"defense":2,"move":"Funkensprung","power":14,"dex":"Flitzt wie ein Funke durch die Glutsenke.","evolve":{"into":"brandmarder","level":13}},
 brandmarder:{"name":"Brandmarder","type":"Feuer","hp":7,"attack":10,"defense":5,"move":"Flammenspur","power":16,"dex":"Zieht einen feurigen Schweif durch die Nacht.","from":"funkenmarder"},
 kohlenkrabbe:{"name":"Kohlenkrabbe","type":"Feuer","hp":5,"attack":7,"defense":4,"move":"Kohlenschere","power":13,"dex":"Wärmt sich gern auf dunklen Lavaklippen.","evolve":{"into":"schmelzkrabbe","level":15}},
 schmelzkrabbe:{"name":"Schmelzkrabbe","type":"Feuer","hp":9,"attack":10,"defense":4,"move":"Magmaschere","power":18,"dex":"Kann mit seinen Scheren sogar Gestein schmelzen.","from":"kohlenkrabbe"},
 sonnenskink:{"name":"Sonnenskink","type":"Feuer","hp":4,"attack":7,"defense":3,"move":"Sonnenzahn","power":12,"dex":"Liegt am liebsten auf sonnenwarmen Felsen."},
 glutgeier:{"name":"Glutgeier","type":"Feuer","hp":5,"attack":8,"defense":4,"move":"Ascheflug","power":13,"dex":"Kreist über den Kratern des Vulkanlandes."},
 ofenmaus:{"name":"Ofenmaus","type":"Feuer","hp":6,"attack":7,"defense":2,"move":"Kohlenstoß","power":14,"dex":"Ihr warmer Bauch knistert wie ein kleiner Ofen."},
 fackelfant:{"name":"Fackelfant","type":"Feuer","hp":4,"attack":8,"defense":3,"move":"Flammenrüssel","power":12,"dex":"Leuchtet anderen Weedmons durch heiße Höhlen."},
 tropfenkoala:{"name":"Tropfenkoala","type":"Wasser","hp":6,"attack":4,"defense":5,"move":"Tropfenschlag","power":12,"dex":"Schläft gern in den Bäumen am Silberfluss.","evolve":{"into":"flutkoala","level":12}},
 flutkoala:{"name":"Flutkoala","type":"Wasser","hp":10,"attack":7,"defense":8,"move":"Strömungsfaust","power":17,"dex":"Lenkt kräftige Wasserströmungen mit seinen Armen.","from":"tropfenkoala"},
 perlnudel:{"name":"Perlnudel","type":"Wasser","hp":8,"attack":4,"defense":4,"move":"Perlenstoß","power":14,"dex":"Sammelt kleine Perlen am Flussgrund.","evolve":{"into":"perlwyrm","level":14},"fishOnly":true},
 perlwyrm:{"name":"Perlwyrm","type":"Wasser","hp":9,"attack":7,"defense":7,"move":"Perlenstrudel","power":16,"dex":"Ein Strudel aus Perlen begleitet jeden seiner Schwünge.","from":"perlnudel","fishOnly":true},
 muschelkind:{"name":"Muschelkind","type":"Wasser","hp":7,"attack":4,"defense":6,"move":"Muschelklapp","power":13,"dex":"Schließt seine Muschel, sobald es erschrickt.","evolve":{"into":"riffpanzer","level":16},"fishOnly":true},
 riffpanzer:{"name":"Riffpanzer","type":"Wasser","hp":11,"attack":7,"defense":6,"move":"Riffbruch","power":18,"dex":"Schützt seine Heimat mit einer festen Riffschale.","from":"muschelkind","fishOnly":true},
 quellpanda:{"name":"Quellpanda","type":"Wasser","hp":6,"attack":4,"defense":5,"move":"Quellstoß","power":12,"dex":"Trinkt nur aus besonders klaren Quellen."},
 schaumrochen:{"name":"Schaumrochen","type":"Wasser","hp":7,"attack":5,"defense":6,"move":"Schaumgleiter","power":13,"dex":"Gleitet ruhig unter der Oberfläche großer Seen.","fishOnly":true},
 seifenqualle:{"name":"Seifenqualle","type":"Wasser","hp":8,"attack":4,"defense":4,"move":"Blasenregen","power":14,"dex":"Steigt bei Regen an die Wasseroberfläche.","fishOnly":true},
 schilfente:{"name":"Schilfente","type":"Wasser","hp":6,"attack":5,"defense":5,"move":"Schilfwirbel","power":12,"dex":"Versteckt sich gern im hohen Schilf."},
 seidenpunkt:{"name":"Seidenpunkt","type":"Insekt","hp":3,"attack":6,"defense":3,"move":"Fadenwurf","power":12,"dex":"Spinnt weiche Seide zwischen Zweigen.","evolve":{"into":"seidenschwinge","level":13}},
 seidenschwinge:{"name":"Seidenschwinge","type":"Insekt","hp":7,"attack":9,"defense":6,"move":"Seidensturm","power":17,"dex":"Webt schimmernde Netze aus Seidenfäden.","from":"seidenpunkt"},
 lackameise:{"name":"Lackameise","type":"Insekt","hp":5,"attack":6,"defense":2,"move":"Kieferbiss","power":14,"dex":"Trägt kleine Samen zu ihrem Nest.","evolve":{"into":"panzerameise","level":15}},
 panzerameise:{"name":"Panzerameise","type":"Insekt","hp":6,"attack":9,"defense":5,"move":"Panzerschere","power":16,"dex":"Führt Kolonien mit ihren mächtigen Kiefern an.","from":"lackameise"},
 blattzikade:{"name":"Blattzikade","type":"Insekt","hp":4,"attack":6,"defense":4,"move":"Zikadenton","power":13,"dex":"Singt in den Baumkronen an warmen Tagen.","evolve":{"into":"chorzikade","level":17}},
 chorzikade:{"name":"Chorzikade","type":"Insekt","hp":8,"attack":9,"defense":4,"move":"Chorwelle","power":18,"dex":"Ihr Gesang klingt wie ein ganzer Waldchor.","from":"blattzikade"},
 glanzlibelle:{"name":"Glanzlibelle","type":"Insekt","hp":3,"attack":6,"defense":3,"move":"Flügelblitz","power":12,"dex":"Schwebt blitzschnell zwischen duftenden Blumen."},
 tropfenspinne:{"name":"Tropfenspinne","type":"Insekt","hp":4,"attack":7,"defense":4,"move":"Netzwurf","power":13,"dex":"Fängt Regentropfen in ihrem glitzernden Netz."},
 bernsteinlaus:{"name":"Bernsteinlaus","type":"Insekt","hp":5,"attack":6,"defense":2,"move":"Harzstoß","power":14,"dex":"Liebt Baumharz, das wie Bernstein glänzt."},
 moosmantis:{"name":"Moosmantis","type":"Insekt","hp":3,"attack":7,"defense":3,"move":"Moossichel","power":12,"dex":"Wartet geduldig, bis ein Windstoß das Moos bewegt."},
 granithamster:{"name":"Granithamster","type":"Stein","hp":7,"attack":5,"defense":7,"move":"Granitroll","power":12,"dex":"Rollt Kieselsteine zu kleinen Vorratshaufen.","evolve":{"into":"granitkoloss","level":14}},
 granitkoloss:{"name":"Granitkoloss","type":"Stein","hp":11,"attack":8,"defense":10,"move":"Bollwerk","power":17,"dex":"Stellt sich wie eine Felswand vor seine Freunde.","from":"granithamster"},
 kieselschuppe:{"name":"Kieselschuppe","type":"Stein","hp":9,"attack":5,"defense":6,"move":"Schuppenwurf","power":14,"dex":"Rollt sich zu einer festen Kugel zusammen.","evolve":{"into":"basaltwall","level":16}},
 basaltwall:{"name":"Basaltwall","type":"Stein","hp":10,"attack":8,"defense":9,"move":"Basaltrolle","power":16,"dex":"Seine dunklen Basaltplatten sind äußerst hart.","from":"kieselschuppe"},
 quarzkitz:{"name":"Quarzkitz","type":"Stein","hp":8,"attack":5,"defense":8,"move":"Quarztritt","power":13,"dex":"Sucht glänzende Kristalle in Felsspalten.","evolve":{"into":"quarzgeweih","level":10}},
 quarzgeweih:{"name":"Quarzgeweih","type":"Stein","hp":12,"attack":8,"defense":8,"move":"Prismaramme","power":18,"dex":"Sein Geweih funkelt im Licht wie ein Prisma.","from":"quarzkitz"},
 sandgolem:{"name":"Sandgolem","type":"Stein","hp":7,"attack":5,"defense":7,"move":"Sandfäuste","power":12,"dex":"Formt sich bei Sonnenaufgang aus festem Sand."},
 obsidianeule:{"name":"Obsidianeule","type":"Stein","hp":8,"attack":6,"defense":8,"move":"Obsidianschwinge","power":13,"dex":"Beobachtet die Landschaft von schwarzen Felsnadeln."},
 marmormaul:{"name":"Marmormaul","type":"Stein","hp":9,"attack":5,"defense":6,"move":"Marmorbeißer","power":14,"dex":"Poliert seinen Panzer an rundem Fels."},
 dornfossil:{"name":"Dornfossil","type":"Stein","hp":7,"attack":6,"defense":7,"move":"Fossilhieb","power":12,"dex":"Trägt uralte Muster auf seinem Rücken."},
 windspatz:{"name":"Windspatz","type":"Luft","hp":3,"attack":6,"defense":3,"move":"Windzupfer","power":12,"dex":"Übt das Fliegen in sanften Aufwinden.","evolve":{"into":"wirbelfeder","level":15}},
 wirbelfeder:{"name":"Wirbelfeder","type":"Luft","hp":7,"attack":9,"defense":6,"move":"Wirbelflug","power":17,"dex":"Kann mit jeder Flügelschwinge einen Wirbel erzeugen.","from":"windspatz"},
 wolkendachs:{"name":"Wolkendachs","type":"Luft","hp":5,"attack":6,"defense":2,"move":"Wolkenrolle","power":14,"dex":"Rollt sich bei Wind zu einer kleinen Wolke zusammen.","evolve":{"into":"himmelsdachs","level":17}},
 himmelsdachs:{"name":"Himmelsdachs","type":"Luft","hp":6,"attack":9,"defense":5,"move":"Himmelsstoß","power":16,"dex":"Lässt sich von starken Winden über Hügel tragen.","from":"wolkendachs"},
 papierdrache:{"name":"Papierdrache","type":"Luft","hp":4,"attack":6,"defense":4,"move":"Faltflug","power":13,"dex":"Seine leichten Schuppen rascheln wie Papier.","evolve":{"into":"fahnenwyrm","level":11}},
 fahnenwyrm:{"name":"Fahnenwyrm","type":"Luft","hp":8,"attack":9,"defense":4,"move":"Sturmbanner","power":18,"dex":"Seine bunten Flügel flattern im Sturm.","from":"papierdrache"},
 mondkauz:{"name":"Mondkauz","type":"Luft","hp":3,"attack":6,"defense":3,"move":"Mondhauch","power":12,"dex":"Fliegt lautlos bei Mondaufgang.","night":true},
 segelmaki:{"name":"Segelmaki","type":"Luft","hp":4,"attack":7,"defense":4,"move":"Segelgleiter","power":13,"dex":"Gleitet zwischen hohen Baumkronen."},
 nimbusgeist:{"name":"Nimbusgeist","type":"Luft","hp":5,"attack":6,"defense":2,"move":"Nebelschwall","power":14,"dex":"Versteckt sich gern in dichten Nebelbänken.","night":true},
 luftkrake:{"name":"Luftkrake","type":"Luft","hp":3,"attack":7,"defense":3,"move":"Lufttentakel","power":12,"dex":"Schwebt an sonnigen Tagen über den Wiesen."},
 voltmaus:{"name":"Voltmaus","type":"Elektro","hp":4,"attack":6,"defense":3,"move":"Spannungsstoß","power":12,"dex":"Sammelt kleine statische Ladungen in den Ohren.","evolve":{"into":"voltknall","level":16}},
 voltknall:{"name":"Voltknall","type":"Elektro","hp":8,"attack":9,"defense":6,"move":"Spannungswelle","power":17,"dex":"Entlädt gespeicherte Energie in hellen Funken.","from":"voltmaus"},
 spulenmolch:{"name":"Spulenmolch","type":"Elektro","hp":6,"attack":6,"defense":2,"move":"Spulenblitz","power":14,"dex":"Wickelt seinen Schweif wie eine Spule ein.","evolve":{"into":"induktivyrm","level":10}},
 induktivyrm:{"name":"Induktivyrm","type":"Elektro","hp":7,"attack":9,"defense":5,"move":"Induktionsstoß","power":16,"dex":"Erzeugt elektrische Felder mit seinem Spiralschweif.","from":"spulenmolch"},
 stromhase:{"name":"Stromhase","type":"Elektro","hp":5,"attack":6,"defense":4,"move":"Stromsprung","power":13,"dex":"Springt bei Gewitter besonders hoch.","evolve":{"into":"blitzlaeufer","level":12}},
 blitzlaeufer:{"name":"Blitzläufer","type":"Elektro","hp":9,"attack":9,"defense":4,"move":"Blitzsprint","power":18,"dex":"Rennt im Zickzack über die Ostweiden.","from":"stromhase"},
 lampenfrosch:{"name":"Lampenfrosch","type":"Elektro","hp":4,"attack":6,"defense":3,"move":"Lichtfunke","power":12,"dex":"Beleuchtet dunkle Pfützen mit seiner Haut."},
 funkenkoi:{"name":"Funkenkoi","type":"Elektro","hp":5,"attack":7,"defense":4,"move":"Stromflosse","power":13,"dex":"Seine Schuppen knistern beim Schwimmen.","fishOnly":true},
 akkuwicht:{"name":"Akkuwicht","type":"Elektro","hp":6,"attack":6,"defense":2,"move":"Ladestoss","power":14,"dex":"Lädt seine Energie an warmen Steinen auf."},
 magnetkrabb:{"name":"Magnetkrabb","type":"Elektro","hp":4,"attack":7,"defense":3,"move":"Magnetfeld","power":12,"dex":"Zieht kleine Metallstücke mit seinen Scheren an."},
 schneemaus:{"name":"Schneemaus","type":"Eis","hp":6,"attack":5,"defense":5,"move":"Schneewurf","power":12,"dex":"Baut kleine Höhlen unter dem Schnee.","evolve":{"into":"frostnager","level":17}},
 frostnager:{"name":"Frostnager","type":"Eis","hp":10,"attack":8,"defense":8,"move":"Frostrolle","power":17,"dex":"Rollt sich bei Schneestürmen zu einer Kugel.","from":"schneemaus"},
 eissprotte:{"name":"Eissprotte","type":"Eis","hp":8,"attack":5,"defense":4,"move":"Eisflosse","power":14,"dex":"Schwimmt selbst unter dicken Eisdecken.","evolve":{"into":"schollenwyrm","level":11},"fishOnly":true},
 schollenwyrm:{"name":"Schollenwyrm","type":"Eis","hp":9,"attack":8,"defense":7,"move":"Schollenbruch","power":16,"dex":"Spaltet treibende Eisschollen mit seinen Flossen.","from":"eissprotte","fishOnly":true},
 frostluchs:{"name":"Frostluchs","type":"Eis","hp":7,"attack":5,"defense":6,"move":"Eiskralle","power":13,"dex":"Seine Pfoten hinterlassen kleine Froststerne.","evolve":{"into":"gletscherluchs","level":13}},
 gletscherluchs:{"name":"Gletscherluchs","type":"Eis","hp":11,"attack":8,"defense":6,"move":"Frostpranke","power":18,"dex":"Jagt über Gletscher, ohne ins Eis einzubrechen.","from":"frostluchs"},
 hagelhirsch:{"name":"Hagelhirsch","type":"Eis","hp":6,"attack":5,"defense":5,"move":"Hagelstoß","power":12,"dex":"Sein Geweih trägt kleine gefrorene Hagelkörner."},
 polarmotte:{"name":"Polarmotte","type":"Eis","hp":7,"attack":6,"defense":6,"move":"Eisstaub","power":13,"dex":"Fliegt sogar durch dichten Schneefall."},
 reifpanda:{"name":"Reifpanda","type":"Eis","hp":8,"attack":5,"defense":4,"move":"Reifwurf","power":14,"dex":"Schüttelt Raureif aus seinem flauschigen Schweif."},
 eiskiesel:{"name":"Eiskiesel","type":"Eis","hp":6,"attack":6,"defense":5,"move":"Eissplitter","power":12,"dex":"Entsteht in gefrorenen Felsritzen."},
 sumpfknolle:{"name":"Sumpfknolle","type":"Natur","hp":5,"attack":5,"defense":4,"move":"Knollenwurf","power":12,"dex":"Wächst in feuchter Erde und mag warme Pfützen.","evolve":{"into":"morastwacht","level":10}},
 morastwacht:{"name":"Morastwacht","type":"Natur","hp":9,"attack":8,"defense":7,"move":"Morastwoge","power":17,"dex":"Schützt den Sumpf mit kräftigen Wurzelarmen.","from":"sumpfknolle"},
 moorlampion:{"name":"Moorlampion","type":"Natur","hp":7,"attack":5,"defense":3,"move":"Dämmerschein","power":14,"dex":"Leuchtet Wanderern den Weg durch das Moor.","evolve":{"into":"moorkron","level":12}},
 moorkron:{"name":"Moorkron","type":"Natur","hp":8,"attack":8,"defense":6,"move":"Moorleuchten","power":16,"dex":"Sein Licht lockt seltene Nachtmonster an.","from":"moorlampion"},
 korallich:{"name":"Korallich","type":"Natur","hp":6,"attack":5,"defense":5,"move":"Rankenstoß","power":13,"dex":"Wächst gern auf nassem Fels am See.","evolve":{"into":"korallenhain","level":14}},
 korallenhain:{"name":"Korallenhain","type":"Natur","hp":10,"attack":8,"defense":5,"move":"Korallenwall","power":18,"dex":"Baut aus seinen Ästen schützende kleine Haine.","from":"korallich"},
 algenhund:{"name":"Algenhund","type":"Natur","hp":5,"attack":5,"defense":4,"move":"Algenpeitsche","power":12,"dex":"Schüttelt Algen von seinem nassen Fell."},
 nebelpilz:{"name":"Nebelpilz","type":"Natur","hp":6,"attack":6,"defense":5,"move":"Nebelspore","power":13,"dex":"Taucht im feuchten Nebel des Sumpfes auf.","night":true},
 wuestenrose:{"name":"Wüstenrose","type":"Natur","hp":7,"attack":5,"defense":3,"move":"Rosenwirbel","power":14,"dex":"Speichert Wasser in ihren dicken Blättern."},
 glowfarn:{"name":"Glühfarn","type":"Natur","hp":5,"attack":6,"defense":4,"move":"Leuchtranke","power":12,"dex":"Erhellt die dunklen Ecken feuchter Höhlen."},
 sternwelpe:{"name":"Sternwelpe","type":"Luft","hp":4,"attack":7,"defense":3,"move":"Sternhieb","power":14,"dex":"Blickt in klaren Nächten gern zu den Sternen.","evolve":{"into":"kosmowacht","level":24},"rare":true},
 kosmowacht:{"name":"Kosmowacht","type":"Luft","hp":8,"attack":10,"defense":6,"move":"Sternensturm","power":19,"dex":"Sein Fell funkelt wie ein klarer Sternenhimmel.","from":"sternwelpe","rare":true},
 kristallgreif:{"name":"Kristallgreif","type":"Stein","hp":10,"attack":6,"defense":6,"move":"Schimmerflug","power":16,"dex":"Sammelt kleine Edelsteine in seinem Nest.","evolve":{"into":"prismagreif","level":28},"rare":true},
 prismagreif:{"name":"Prismagreif","type":"Stein","hp":11,"attack":9,"defense":9,"move":"Prismenflug","power":18,"dex":"Seine Flügel zerlegen Licht in viele Farben.","from":"kristallgreif","rare":true},
 mondhorn:{"name":"Mondhorn","type":"Luft","hp":5,"attack":7,"defense":4,"move":"Mondtritt","power":15,"dex":"Erscheint bevorzugt in stillen Nächten.","evolve":{"into":"nachtgalopp","level":32},"rare":true},
 nachtgalopp:{"name":"Nachtgalopp","type":"Luft","hp":9,"attack":10,"defense":4,"move":"Nachtorkan","power":20,"dex":"Galoppiert lautlos durch dunkle Schluchten.","from":"mondhorn","rare":true},
 sonnenphoenix:{"name":"Sonnenphönix","type":"Feuer","hp":5,"attack":8,"defense":3,"move":"Sonnenbrand","power":14,"dex":"Schwingt sich aus der Wärme eines Vulkans empor.","rare":true},
 felswyvern:{"name":"Felswyvern","type":"Stein","hp":9,"attack":7,"defense":8,"move":"Felsflug","power":15,"dex":"Lebt in hohen Klippen und tiefen Höhlen.","rare":true},
 polarwyrm:{"name":"Polarwyrm","type":"Eis","hp":9,"attack":6,"defense":4,"move":"Nordlicht","power":16,"dex":"Sein Schweif schimmert wie ein Nordlicht.","rare":true},
 donnerrabe:{"name":"Donnerrabe","type":"Elektro","hp":5,"attack":8,"defense":3,"move":"Donnerfeder","power":14,"dex":"Kreist bei Gewitter über hohen Bergen.","rare":true}
};
const ORDER=['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin','pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','glimmraupe','funkenfalter','zitterigel','donnerigel','wolkenschaf','teichkroet','schleimschneck','rankennatter','hornkaefer','kieselkatz','felsbrock','sturmfalke','glutferkel','glutkeiler','flockenrobbe','gletscherrobbe','raureiffuchs','schattling','mondflatter','flossling','wellenhai','sumpflurch','pingeis','kaiserpingeis','kristallis','kaktling','eichhorni','rindenbaer','florelle','sandskorp','felsbock','maulwurz','magmolch','irrlicht','sturmling','laternfisch','schattenflaum','knospling','rosenwacht','kleeotter','kleehain','zapfenzwerg','tannengroll','orchidechse','birkengeist','beerenmops','farnwiesel','aschefloh','ascheklaue','funkenmarder','brandmarder','kohlenkrabbe','schmelzkrabbe','sonnenskink','glutgeier','ofenmaus','fackelfant','tropfenkoala','flutkoala','perlnudel','perlwyrm','muschelkind','riffpanzer','quellpanda','schaumrochen','seifenqualle','schilfente','seidenpunkt','seidenschwinge','lackameise','panzerameise','blattzikade','chorzikade','glanzlibelle','tropfenspinne','bernsteinlaus','moosmantis','granithamster','granitkoloss','kieselschuppe','basaltwall','quarzkitz','quarzgeweih','sandgolem','obsidianeule','marmormaul','dornfossil','windspatz','wirbelfeder','wolkendachs','himmelsdachs','papierdrache','fahnenwyrm','mondkauz','segelmaki','nimbusgeist','luftkrake','voltmaus','voltknall','spulenmolch','induktivyrm','stromhase','blitzlaeufer','lampenfrosch','funkenkoi','akkuwicht','magnetkrabb','schneemaus','frostnager','eissprotte','schollenwyrm','frostluchs','gletscherluchs','hagelhirsch','polarmotte','reifpanda','eiskiesel','sumpfknolle','morastwacht','moorlampion','moorkron','korallich','korallenhain','algenhund','nebelpilz','wuestenrose','glowfarn','sternwelpe','kosmowacht','kristallgreif','prismagreif','mondhorn','nachtgalopp','sonnenphoenix','felswyvern','polarwyrm','donnerrabe'];
/* Neue eigenständige Arten (650 Gesamtarten). */
const REEF=typeof module!=='undefined'&&module.exports?require('./expansion-reef.js'):(root.MWReefSpecies||{});
const SPACE=typeof module!=='undefined'&&module.exports?require('./expansion-space.js'):(root.MWSpaceSpecies||{});
const MEGA={...(typeof module!=='undefined'&&module.exports?require('./mega-species.js'):root.MWMegaSpecies),...(typeof module!=='undefined'&&module.exports?require('./expansion-2000.js'):root.MWExpansion2000),...(typeof module!=='undefined'&&module.exports?require('./expansion-frontier.js'):root.MWFrontierSpecies),...REEF,...SPACE};
for(const [id,sp] of Object.entries(MEGA)) { SPECIES[id]=sp; ORDER.push(id); }
// Original Weedmons: 27 new second stages. Append to ORDER so every historical
// bestiary index, species ID and saved creature remains stable.
const CLASSIC_EVOLUTIONS=[
 ["mooskrabb","moospanzer","Moospanzer",18,11,7,10,"Moosramme",18,"Sein gewaltiger Steinschild trägt einen lebenden Miniaturwald.","land"],
 ["daemmerflaum","daemmerkrone","Dämmerkrone",20,7,10,5,"Dämmerorkan",19,"Seine sternverzierten Schwingen leuchten über nächtlichen Wäldern.","fly"],
 ["minzhopp","minzspringer","Minzspringer",16,7,9,5,"Minzwirbel",17,"Mit seinen langen Blattohren spürt es jede Bewegung im Dickicht.","land"],
 ["wolkenschaf","sturmwidder","Sturmwidder",24,11,7,8,"Wolkenramme",19,"Zwischen seinen gewaltigen Wolkenhörnern knistert die Luft.","land"],
 ["teichkroet","sumpftitan","Sumpftitan",20,11,8,7,"Lotuswelle",18,"Seine riesige Lotuskrone spendet kleineren Weedmons Schutz.","swim"],
 ["schleimschneck","kristallschneck","Kristallschneck",22,13,6,10,"Prismenflut",18,"Sein Kristallgehäuse bündelt das Licht zu schillernden Wellen.",""],
 ["rankennatter","rankenkaiser","Rankenkaiser",24,8,11,6,"Dornenstrudel",20,"Unter seiner Blattkrone wachsen immer neue schützende Ranken.",""],
 ["hornkaefer","saphirhorn","Saphirhorn",24,9,10,10,"Saphirramme",20,"Das goldene Horn und der blaue Chitinpanzer sind fast unzerbrechlich.",""],
 ["kieselkatz","granitpanther","Granitpanther",22,9,10,8,"Granitkralle",19,"Schleicht mit federnden Steinpfoten lautlos durch felsiges Gelände.","land"],
 ["felsbrock","felsgigant","Felsgigant",26,15,9,12,"Bebenfaust",21,"Seine Fäuste formen Schluchten; in den Fugen seines Panzers wachsen Pflanzen.",""],
 ["sturmfalke","sturmkaiserfalke","Sturmkaiserfalke",26,8,12,6,"Himmelssturz",21,"Schneidet mit riesigen Schwingen selbst durch die heftigsten Stürme.","fly"],
 ["raureiffuchs","frostjaeger","Frostjäger",26,8,11,6,"Frostkralle",21,"Seine eisige Krone funkelt, wenn es durch Schneestürme jagt.","land"],
 ["schattling","schattenfuerst","Schattenfürst",24,10,10,7,"Nachtwirbel",20,"Tanzt im Licht seiner violetten Nebelkugeln durch die Nacht.",""],
 ["mondflatter","eklipsenflatter","Eklipsenflatter",26,8,11,6,"Eklipsenstoß",21,"Über seinen Schwingen schwebt ein goldener Ring wie bei einer Finsternis.","fly"],
 ["sumpflurch","korallenaxol","Korallenaxol",20,12,8,7,"Korallenbrandung",18,"Die prächtigen verzweigten Kiemen lesen jede Strömung des Wassers.","swim"],
 ["kristallis","eisprismatitan","Eisprismatitan",28,13,9,12,"Prismenfaust",21,"In seiner Brust pulsiert ein Kristall, der niemals schmilzt.",""],
 ["kaktling","dornenkoloss","Dornenkoloss",22,11,9,10,"Dornenorkan",19,"Sein massiver Kaktuskörper trägt einen Kranz aus Wüstenblüten.",""],
 ["eichhorni","eichelwacht","Eichelwacht",18,8,10,6,"Eichelhagel",18,"Trägt seinen Schatz aus Eicheln als stolze Rüstung durch den Wald.",""],
 ["rindenbaer","waldurbaer","Waldurbär",30,15,12,10,"Urwaldpranke",23,"Auf seinem Rücken wächst ein ganzer Hain aus uralten Bäumen und Pilzen.","land"],
 ["florelle","bluetenkaiserin","Blütenkaiserin",22,9,9,7,"Blütenregen",19,"Wo ihre majestätischen Blütenflügel vorbeiziehen, sprießen Blumen.",""],
 ["sandskorp","goldskorpion","Goldskorpion",26,9,11,9,"Sonnenstachel",21,"Wüstensand poliert seinen goldfarbenen Chitinpanzer bis er glänzt.",""],
 ["felsbock","gipfelbock","Gipfelbock",26,11,11,10,"Gipfelramme",21,"Seine monumentalen Hörner tragen die Spuren vieler Bergstürme.","land"],
 ["maulwurz","minenmaul","Minenmaul",22,11,10,9,"Tiefenbohrer",19,"Durchbohrt mit riesigen Klauen sogar die härtesten Erzadern.",""],
 ["magmolch","lavadrakon","Lavadrakon",28,11,11,9,"Magmabiss",22,"Aus den glühenden Rissen seines Schuppenpanzers fließt flüssiges Gestein.","land"],
 ["irrlicht","seelenbrand","Seelenbrand",24,8,11,6,"Geisterinferno",21,"Seine leuchtend blauen Flammen tanzen lautlos im Dunkeln.",""],
 ["sturmling","gewittergroll","Gewittergroll",26,9,12,8,"Donnerfront",21,"In seinem dunklen Wolkenleib sammeln sich gewaltige elektrische Ladungen.",""],
 ["laternfisch","abgrundlaterne","Abgrundlaterne",28,13,11,9,"Tiefenblitz",22,"Seine goldene Laterne leuchtet selbst in der schwarzen Tiefe der Seen.",""],
];
// 100 additional individually designed evolutions of previously single-stage Weedmons.
const CLASSIC_EVOLUTIONS_2=[
 ["orchidechse","orchidrache","Orchidrache",20,7,8,6,"Orchideenorkan",17,"Seine Blütenkrone lockt seltene Bestäuber an; im Kampf wirbelt er scharfkantige Blütenblätter auf.",[],[]],
 ["birkengeist","birkenkoenig","Birkenkönig",22,8,8,8,"Wurzelkrone",17,"In seinem verzweigten Geweih wachsen im Frühjahr ganze Birkenzweige.",["land"],[]],
 ["beerenmops","beerenwacht","Beerenwacht",22,10,7,5,"Beerenhagel",19,"Seine Beeren speichern Sonnenlicht. Er beschützt kleinere Waldbewohner.",["land"],[]],
 ["farnwiesel","farnjaeger","Farnjäger",19,7,9,6,"Farnklingen",16,"Die lang gezogenen Farnwedel auf seinem Rücken rascheln erst, wenn es bereits angesprungen ist.",[],[]],
 ["sonnenskink","solarvaran","Solarvaran",20,6,9,6,"Sonnenrad",17,"Seine goldenen Rückenschuppen speichern die Hitze der Mittagssonne.",["land"],[]],
 ["glutgeier","aschenkaiser","Aschenkaiser",22,8,10,6,"Glutsturz",17,"Sein gewaltiges Gefieder glüht am Rand wie der Krater eines Vulkans.",["fly"],["fly"]],
 ["ofenmaus","schmelzhamster","Schmelzhamster",22,8,10,4,"Ofenexplosion",19,"Der Ofenkern im Bauch lässt seine riesigen Ohren rot aufleuchten.",[],[]],
 ["fackelfant","magmamammut","Magmamammut",19,6,10,6,"Lavastampfer",16,"Durch seinen Rüssel presst er einen Strom heißer Funken.",["land"],["land"]],
 ["quellpanda","lotuswaechter","Lotuswächter",20,9,6,7,"Quellenwoge",17,"Die prächtige Lotuskrone spendet selbst in trockenen Tälern frisches Wasser.",[],[]],
 ["schaumrochen","brandungsmanta","Brandungsmanta",23,9,8,8,"Schaumorkan",17,"Über seinen Flossen ziehen weiße Wellenmuster wie auf offenem Meer.",["swim"],["swim"]],
 ["seifenqualle","perlenschimmer","Perlenschimmer",23,10,6,7,"Prismenflut",19,"In ihrem durchscheinenden Schirm spiegeln sich sämtliche Farben des Mondlichts.",[],[]],
 ["schilfente","schilfprinz","Schilfprinz",20,9,7,7,"Schilfsturm",16,"Die langen Schilffedern seiner Krone kündigen das Wetter am Ufer an.",[],[]],
 ["glanzlibelle","prismenlibelle","Prismenlibelle",19,5,9,5,"Kristallflügelschlag",17,"Vier schimmernde Flügel zerlegen Sonnenlicht in helle Spektralfarben.",[],[]],
 ["tropfenspinne","orbtarantel","Orbtarantel",21,6,9,7,"Tropfennetz",17,"Im großen Wasserkugelpanzer sammelt sie schwebende Nebeltropfen.",[],[]],
 ["bernsteinlaus","bernsteinkoenig","Bernsteinkönig",21,8,8,4,"Harzbrecher",19,"Sein polierter Bernsteinpanzer schützt Erinnerungen an uralte Wälder.",[],[]],
 ["moosmantis","moosklinge","Moosklinge",18,5,10,5,"Moossichel",16,"Seine blattartigen Sensen sind so geschickt, dass er zwischen Gräsern kaum zu sehen ist.",[],[]],
 ["sandgolem","duenenkoloss","Dünenkoloss",22,9,7,10,"Sandbeben",17,"Wind und Sand haben die Runen in seine riesigen Schultern gemeißelt.",[],[]],
 ["obsidianeule","obsidiankauz","Obsidiankauz",25,11,8,10,"Splitterschwinge",17,"Schwarze Kristallfedern bedecken seine Flügel wie eine Rüstung.",["fly"],["fly"]],
 ["marmormaul","marmorburg","Marmorburg",25,11,8,8,"Marmorwalze",19,"Sein kunstvoll gefügter Steinpanzer schließt sich zu einer rollenden Festung.",["land"],[]],
 ["dornfossil","spiralfossar","Spiralfossar",22,9,8,10,"Fossilramme",16,"Auf seinem Rücken wächst das gedrehte Gehäuse eines uralten Fossils.",[],[]],
 ["mondkauz","mondorakel","Mondorakel",19,6,8,5,"Mondsichelflug",17,"Die leuchtende Sichel auf der Brust dient nachts als verlässlicher Wegweiser.",["fly"],["fly"]],
 ["segelmaki","segelstreifer","Segelstreifer",21,6,10,6,"Segelwirbel",17,"Mit seiner riesigen Gleitmembran überquert er mühelos tiefe Schluchten.",[],[]],
 ["nimbusgeist","nimbusvulpin","Nimbusvulpin",21,7,8,5,"Wolkenpranke",19,"Seine Schweife lösen sich im Wind in winzige flauschige Wolken auf.",["land"],[]],
 ["luftkrake","wirbelpolyp","Wirbelpolyp",18,6,9,5,"Himmelsstrudel",16,"Acht schweifende Arme formen schwebende Wirbel um seine Krone.",[],[]],
 ["lampenfrosch","donnerkroete","Donnerkröte",19,6,9,5,"Laternenblitz",17,"In den großen goldenen Lichtblasen sammelt sie elektrische Ladung.",[],[]],
 ["funkenkoi","blitzkarpfen","Blitzkarpfen",22,7,9,7,"Koi-Gewitter",17,"Seine langen blauen Flossen blitzen bei jedem kräftigen Flossenschlag auf.",[],[]],
 ["akkuwicht","reaktorkaefer","Reaktorkäfer",22,9,8,4,"Reaktorpuls",19,"Ein leuchtender grüner Energiekern versorgt die beweglichen Panzerplatten.",[],[]],
 ["magnetkrabb","polkrabbe","Polkrabbe",19,6,10,5,"Magnetsturm",16,"Ihre magnetischen Scheren ziehen metallische Splitter aus dem Sand.",[],[]],
 ["hagelhirsch","eisgeweih","Eisgeweih",21,8,7,8,"Hagelkrone",17,"Sein vielverzweigtes Eisgeweih wächst in jeder Winternacht weiter.",["land"],["land"]],
 ["polarmotte","auroramotte","Auroramotte",23,10,8,8,"Schneefaltersturm",17,"Ihre Flügel zeichnen Schneekristalle in die eiskalte Nachtluft.",[],[]],
 ["reifpanda","reifschweif","Reifschweif",23,10,8,6,"Frostrolle",19,"Sein dichter Ringelschweif schützt ihn vor dem beißendsten Schneesturm.",["land"],["land"]],
 ["eiskiesel","gletscherkern","Gletscherkern",20,8,8,8,"Kristallbeben",16,"In seinem Steinkörper wächst ein mächtiger blauer Gletscherkristall.",[],[]],
 ["algenhund","tangwaechter","Tangwächter",20,8,7,6,"Algenwoge",17,"Seine langen Tangsträhnen flattern, obwohl er sich an Land bewegt.",["land"],["land"]],
 ["nebelpilz","nebelmyzel","Nebelmyzel",22,8,9,7,"Sporennebel",17,"Der türkise Pilzhut leuchtet über dem Boden wie eine geheimnisvolle Laterne.",[],[]],
 ["wuestenrose","wuestenrosenpanzer","Wüstenrosenpanzer",22,9,7,6,"Dornrosenwall",19,"Die gewaltige Wüstenrose im Panzer bleibt selbst in größter Hitze frisch.",[],[]],
 ["glowfarn","leuchtfarnwyrm","Leuchtfarnwyrm",19,8,8,6,"Farnfunken",16,"Die leuchtenden Blattfächer am Schwanz markieren geheime Waldpfade.",[],[]],
 ["sonnenphoenix","heliophoenix","Heliophönix",21,7,11,5,"Sonneninferno",19,"Seine Flammenfedern erscheinen am Horizont wie eine zweite aufgehende Sonne.",["fly"],["fly"]],
 ["felswyvern","bergdrakon","Bergdrakon",26,11,9,11,"Gipfelschlag",19,"Zwischen den steinernen Hornvorsprüngen wachsen goldene Mineraladern.",["fly"],["fly"]],
 ["polarwyrm","kristallwyvern","Kristallwyvern",24,12,8,6,"Gletscherflug",21,"Seine gläsernen Flügel brechen das Licht in eisblaue und violette Farben.",["fly"],["fly"]],
 ["donnerrabe","gewitterkralle","Gewitterkralle",20,7,11,5,"Donnersturz",18,"Seine dunklen Federn laden sich vor jedem Gewitter elektrisch auf.",["fly"],["fly"]],
 ["mw151","rankenflitzer","Rankenflitzer",22,11,7,7,"Rankensprung",19,"Mit seinen langen Hinterbeinen und grünen Ohren springt er weit über Baumstämme.",["land"],[]],
 ["mw152","dornbollwerk","Dornbollwerk",23,11,7,7,"Blattstachelwalze",18,"Seine dichten Blattstacheln bilden eine kugelrunde Schutzrüstung.",[],[]],
 ["mw153","keimfalter","Keimfalter",24,9,8,8,"Keimflügel",18,"Aus den winzigen Keimblättern sind prächtig gemusterte Schmetterlingsflügel geworden.",[],[]],
 ["mw154","laubsaenger","Laubsänger",18,8,7,5,"Blättergesang",17,"Er pfeift melodische Signale durch die Blätter seiner Flügel.",[],[]],
 ["mw155","honigregent","Honigregent",19,8,6,5,"Honigwelle",17,"Das füllige goldene Fell um seinen Hals duftet nach wildem Honig.",[],[]],
 ["mw156","punktgigant","Punktgigant",20,6,7,6,"Punktpanzerstoß",16,"Seine roten Panzerplatten reflektieren Licht wie lackierter Stein.",[],[]],
 ["mw157","gruenspiral","Grünspiral",24,11,6,8,"Spiralhieb",16,"Der große spiralige Blattschwanz hebt sich bei Gefahr aus dem Dickicht.",[],[]],
 ["mw158","keimkoloss","Keimkoloss",21,11,6,8,"Wurzelquell",15,"In seinem durchsichtigen Körper schwimmen unzählige lebendige Samen.",[],[]],
 ["mw159","pilzfuerst","Pilzfürst",23,9,10,8,"Sporenkrone",19,"Unter seinem roten Schirm finden winzige Weedmons Schutz vor Regen.",[],[]],
 ["mw160","glockenbluete","Glockenblüte",21,8,9,5,"Blütenglocken",18,"Bei Bewegung erklingt ihre riesige Blütenkrone ganz leise.",[],[]],
 ["mw161","nusshueter","Nusshüter",22,7,9,5,"Eichelwirbel",19,"Seine enorme Farnrute dient ihm als Schutz beim Sammeln von Nüssen.",[],[]],
 ["mw162","farnphantom","Farnphantom",22,11,10,6,"Farnschweif",17,"Seine üppigen Blattschweife lassen die Gestalt im Unterholz verschwinden.",["land"],[]],
 ["mw163","hornbaron","Hornbaron",23,10,9,8,"Geweihzange",18,"Seine bronzenen Hornzangen können dicke Baumrinde mühelos spalten.",[],[]],
 ["mw164","klingensichel","Klingensichel",23,10,8,8,"Doppelsichel",16,"Die eleganten grünen Fangarme tragen leuchtend rote Schneiden.",[],[]],
 ["mw165","seidenorakel","Seidenorakel",22,8,9,4,"Seidensturm",17,"Die Augenflecken auf ihren seidigen Flügeln schrecken große Gegner ab.",[],[]],
 ["mw166","dornarachne","Dornarachne",19,7,8,6,"Rankennetz",15,"Ihr Dornenkamm schützt das Netz, das sie zwischen Bäumen spannt.",[],[]],
 ["mw167","laubadler","Laubadler",20,7,8,6,"Laubschwingen",16,"Seine federartigen Blätter rauschen wie ein ganzer Wald im Wind.",["fly"],[]],
 ["mw168","teichkoenig","Teichkönig",23,11,8,6,"Seerosenstampfer",18,"Seine enorme Blattkrone bietet kleinen Teichbewohnern Schatten.",[],[]],
 ["mw169","bluetenwandler","Blütenwandler",24,10,7,8,"Blütentarnung",19,"An seinen Schuppen blühen rosa Blüten, die sich mit seiner Stimmung verändern.",[],[]],
 ["mw170","sakurahirsch","Sakurahirsch",21,10,7,8,"Blütengeweih",17,"Sein prächtiges Geweih ist selbst im Winter mit zarten Kirschblüten bedeckt.",["land"],["land"]],
 ["mw251","flammensalam","Flammensalam",19,6,9,4,"Schweifbrand",16,"Sein massiver Flammenschwanz brennt auch in strömendem Regen.",[],[]],
 ["mw252","basaltkroete","Basaltkröte",22,11,7,5,"Lavapanzerstoß",18,"Unter den schwarzen Panzerplatten fließt glühendes Gestein.",[],[]],
 ["mw253","granithase","Granithase",23,11,7,5,"Glutsteinsprung",19,"Die langen steinernen Ohren knistern durch ihre heißen Mineraladern.",[],[]],
 ["mw254","glutwirbel","Glutwirbel",20,9,8,6,"Feuerstrudel",17,"Sein Körper nimmt die Form eines mächtigen, in sich wirbelnden Feuers an.",[],[]],
 ["mw255","flammengreif","Flammengreif",21,8,7,8,"Feuergefieder",18,"Die Federn an seinen Schwingen glühen wie frisch geschmiedetes Metall.",["fly"],[]],
 ["mw256","basaltnashorn","Basaltnashorn",21,8,6,8,"Vulkanramme",16,"Sein goldenes Horn ist durch den Druck des Gesteins ungewöhnlich hart geworden.",["land"],[]],
 ["mw257","kohleschere","Kohleschere",20,6,7,4,"Magmazange",17,"Die Spitzen seiner Zangen und seines Stachels glühen selbst nachts.",[],[]],
 ["mw258","rubinbollwerk","Rubinbollwerk",20,11,6,6,"Rubinramme",15,"Riesige Rubinkristalle beschützen seinen gedrungenen Steinkörper.",[],[]],
 ["mw259","runentitan","Runentitan",21,11,6,6,"Runenbeben",16,"Ein glühendes Zeichen auf seiner Brust hält die Steinsegmente zusammen.",[],[]],
 ["mw260","ignidrache","Ignidrache",23,9,10,6,"Drachenflamme",18,"Sein goldener Brustpanzer leuchtet vor jedem kräftigen Flammenstoß.",["land","fly"],["land","fly"]],
 ["mw261","fenninferno","Fenninferno",23,7,9,8,"Flammenschweifsturm",19,"Drei lodernde Schweife ziehen glühende Spuren durch die Dunkelheit.",["land"],["land"]],
 ["mw262","schieferfestung","Schieferfestung",20,7,9,8,"Schieferwalze",18,"Schwere geschichtete Schieferplatten bilden seinen widerstandsfähigen Panzer.",[],[]],
 ["mw263","lavakronbock","Lavakronbock",22,11,10,4,"Lavahornstoß",18,"Die gewaltigen Hörner speichern Hitze wie glühende Steinschmelze.",["land"],[]],
 ["mw264","vulkanwacht","Vulkanwacht",23,10,9,6,"Kratereruption",17,"Aus den Felsspalten seines Körpers steigen kleine Rauchwolken auf.",[],[]],
 ["mw265","glutsperberfuerst","Glutsperberfürst",23,10,8,6,"Vulkansturz",17,"Sein gewaltiges goldenes Gefieder wirkt im Sturzflug wie eine Feuerspur.",["fly"],["fly"]],
 ["mw266","rubinkrater","Rubinkrater",20,8,9,7,"Kristallstampfer",16,"In seinem massiven schwarzen Panzer funkeln rote Kristalle.",[],[]],
 ["mw267","bohrpanzer","Bohrpanzer",21,7,8,9,"Plattendurchbruch",16,"Die geriffelte Steinschnauze ist ein natürlicher Bohrer.",[],[]],
 ["mw268","rubinstegor","Rubinstegor",20,7,8,4,"Rubinsplitter",15,"Rote Kristalltürme wachsen auf dem massiven Rücken dieses Steinwesens.",[],[]],
 ["mw269","glutrunengolem","Glutrunengolem",23,11,8,4,"Runenentladung",19,"Der kreisrunde Kern glüht stärker, je mehr Steinplatten er sammelt.",[],[]],
 ["mw270","vulkanschwinge","Vulkanschwinge",20,10,7,6,"Vulkanflügel",18,"Seine ausladenden Flügel lassen heiße Luft über zerklüftete Felsen strömen.",["land","fly"],[]],
 ["mw276","felszangenlord","Felszangenlord",21,11,7,6,"Steinzangenstoß",17,"Seine riesigen Zangen schützen einen dichten Panzer aus spitzem Gestein.",[],[]],
 ["mw286","lavastachler","Lavastachler",23,11,10,5,"Kristallwall",16,"Die orangefarbenen Kristallplatten auf seinem Rücken leuchten im Dunkeln.",["land"],["land"]],
 ["mw293","magmabueffel","Magmabüffel",24,10,8,8,"Magmaansturm",19,"Unter seiner dunklen steinernen Haut ziehen glühende Risse entlang.",["land"],["land"]],
 ["mw303","granitrammer","Granitrammer",22,12,10,6,"Granitlanze",17,"Seine massiven Hornspitzen bilden einen natürlichen mineralischen Rammbock.",["land"],[]],
 ["mw313","klippenzerber","Klippenzerber",23,13,10,5,"Klippenramme",19,"Der kupferfarbene Nackenschild schützt seinen gewaltigen Kopf.",[],[]],
 ["mw323","infernostier","Infernostier",27,14,10,9,"Infernoansturm",21,"Mit seinen glühenden Hörnern zieht er über die erstarrten Lavafelder.",["land"],["land"]],
 ["mw351","wellenfuerst","Wellenfürst",22,8,8,6,"Brandungsrolle",16,"Seine üppige blaue Mähne ist stets so kühl wie das offene Meer.",["swim"],[]],
 ["mw352","frostimperator","Frostimperator",19,6,9,7,"Eisflügelschlag",15,"Der goldene Kronenkamm hebt sich klar von seinem schneeweißen Gefieder ab.",[],[]],
 ["mw353","perlenregent","Perlenregent",22,11,7,8,"Perlenflut",19,"Die riesige schimmernde Perle in seinen Pfoten wurde jahrelang poliert.",["swim"],["swim"]],
 ["mw354","azurmeduse","Azurmeduse",23,11,7,8,"Quallenströmung",18,"Ihre gewellten azurfarbenen Tentakel folgen den Tiefenströmungen.",[],[]],
 ["mw355","riffkroner","Riffkroner",22,9,8,4,"Korallenwoge",18,"Die prächtigen goldenen Kiemen erinnern an ein lebendiges Korallenriff.",[],[]],
 ["mw356","korallentitan","Korallentitan",19,8,7,6,"Korallenwall",17,"Auf seinem gewaltigen Panzer wachsen ganze kleine Korallenwälder.",["swim"],["swim"]],
 ["mw357","frostaxolwyrm","Frostaxolwyrm",19,8,6,6,"Eiskiemensturm",17,"Seine äußeren Kiemen sind zu glitzernden blauen Kristallfächern geworden.",["swim"],[]],
 ["mw358","goldfinn","Goldfinn",20,6,7,7,"Segelflossenstoß",16,"Mit seinen riesigen goldblauen Segelflossen gleitet er durch tiefe Gewässer.",["swim"],["swim"]],
 ["mw359","stachelkugel","Stachelkugel",24,11,6,9,"Stachelflut",16,"Seine eisblauen Stacheln bilden einen eindrucksvollen radialen Schutz.",[],[]],
 ["mw360","reifkaiser","Reifkaiser",19,11,6,4,"Gletscherwelle",15,"Seine langen eisigen Kopffedern zeigen die Richtung kalter Meereströmungen an.",["swim"],["swim"]],
 ["mw361","riffhairoyal","Riffhairoyal",19,8,7,5,"Haifangwoge",16,"Die hellen Streifen auf seinem Rücken brechen die Sonnenstrahlen unter Wasser.",["swim"],["swim"]],
 ["mw362","narwalkoenig","Narwalkönig",21,7,9,6,"Spiraltuskschlag",18,"Der prächtige spiralförmige Stoßzahn wächst über viele Winter hinweg.",["swim"],["swim"]],
 ["mw363","sternenmantarochen","Sternenmantarochen",22,7,9,6,"Sternenströmung",19,"Die leuchtenden Sternbilder auf seinen Flügeln wandern mit den Jahreszeiten.",["swim"],["swim"]],
 ["mw364","azurkalmar","Azurkalmar",22,11,10,7,"Tiefenstrudel",17,"Sein blauer Mantel schimmert wie Mondlicht, während seine Arme das Wasser durchkämmen.",["swim"],[]],
];
// Third wave: 100 older, previously single-stage Weedmons.
const CLASSIC_EVOLUTIONS_3=[
 ["mw365","riffkronkrabbe","Riffkronkrabbe",18,11,10,8,"Korallenzange",18,"Das Korallengeweih auf ihrem Panzer schützt junge Riffbewohner.",["swim"],[]],
 ["mw366","gletschereinsiedler","Gletscher-Einsiedler",19,11,8,5,"Eiszangenflut",16,"Sein mächtiges Schneckengehäuse trägt gefrorene Wellen.",[],[]],
 ["mw367","perlenthron","Perlenthron",20,9,8,5,"Perlenorkan",16,"Seine schimmernden Schalen hüten eine Perle voller Gezeitenkraft.",[],[]],
 ["mw368","rubinstern","Rubinstern",21,9,9,6,"Sternenprall",15,"Fünf kräftige Arme lenken Strömungen wie ein lebender Kompass.",[],[]],
 ["mw369","azurseepferd","Azurseepferd",22,7,8,8,"Azurspirale",16,"Seine Krone erlaubt ihm, selbst gegen starke Strömungen zu schwimmen.",["swim"],[]],
 ["mw370","nordfrostfenn","Nordfrostfenn",23,13,7,7,"Nordfrostsprung",18,"Der dichte Frostpelz hält selbst arktischer Kälte stand.",["land"],[]],
 ["mw371","kristallfestung","Kristallfestung",24,11,9,8,"Eisschildstoß",19,"Die Kristalle auf seinem schweren Schild wachsen zu schützenden Eisbergen.",[],[]],
 ["mw372","gezeitenkranich","Gezeitenkranich",18,11,8,5,"Wellenflügelschlag",19,"Seine ausladenden Flügel ziehen schmale Wellen über den See.",[],[]],
 ["mw373","korallenkronlurch","Korallenkronlurch",19,9,8,5,"Korallenpeitsche",19,"Aus seinem Rücken wächst ein riesiges lebendes Riff.",["swim"],[]],
 ["mw377","runenoktopus","Runenoktopus",20,12,8,4,"Runenstrudel",16,"Die goldenen Zeichen auf den langen Armen leuchten bei jeder Flut.",["swim"],["swim"]],
 ["mw378","tiefenstachel","Tiefenstachel",21,10,7,6,"Stachelflut",16,"Seine violetten Stacheln fächern sich zum Schutz gegen Räuber auf.",[],[]],
 ["mw379","frostlanzenhase","Frostlanzenhase",22,10,10,5,"Eislanzenlauf",19,"Mit seinen kristallenen Ohren bricht er durch Schneekrusten.",["land"],[]],
 ["mw381","sichelflossenhai","Sichelflossenhai",23,12,11,7,"Sichelbrandung",20,"Die gebogene Rückenflosse spaltet selbst schwere Wellen.",["swim"],["swim"]],
 ["mw382","ambosshai","Ambosshai",24,12,10,9,"Hammerbrandung",18,"Der breite Kopf spürt jede noch so feine Bewegung im Wasser.",["swim"],[]],
 ["mw383","saegeschwert","Sägeschwert",18,10,10,4,"Sägefontäne",18,"Die lange gezackte Schnauze schneidet durch dichte Tangfelder.",["swim"],[]],
 ["mw387","prismenzangenkaiser","Prismenzangenkaiser",19,13,10,8,"Prismenzange",16,"Seine großen Kristallzangen brechen Sonnenlicht in allen Farben.",[],[]],
 ["mw388","reifspirale","Reifspirale",20,11,8,9,"Reifwindung",20,"Ein Kranz scharfer Frostschuppen schützt den gewundenen Körper.",[],[]],
 ["mw389","schneekronkauz","Schneekronkauz",21,11,8,4,"Schneekronsturz",19,"Sein weißes Gefieder bleibt selbst im Schneesturm trocken.",["fly"],["fly"]],
 ["mw391","brandungsmaehne","Brandungsmähne",22,14,10,7,"Mähnenflut",19,"Mit seiner kräftigen Flossenmähne gleitet er durch wilde Brandung.",["swim"],[]],
 ["mw398","nordkristalldrache","Nordkristalldrache",23,14,11,9,"Nordlichtstoß",20,"Seine Eisflügel tragen ihn mühelos über gefrorene Gebirgspässe.",["fly"],["fly"]],
 ["mw401","sternengezeitenwal","Sternengezeitenwal",24,9,11,6,"Sterngezeiten",20,"Auf seiner Haut erscheinen die Sternbilder der tiefsten Meere.",["swim"],["swim"]],
 ["mw408","strudelrachen","Strudelrachen",20,15,10,7,"Strudelbiss",19,"Seine schlangenartige Gestalt kann gewaltige Wasserwirbel erzeugen.",["swim"],[]],
 ["mw411","klingenfinnenregent","Klingenfinnenregent",25,11,9,6,"Finnenklinge",19,"Die langen Klingenflossen dienen ihm zur Verteidigung.",["swim"],["swim"]],
 ["mw421","tiefenpanzerhai","Tiefenpanzerhai",26,13,11,9,"Panzerbrandung",19,"Mehrere Reihen massiver Schuppen schützen ihn in den Tiefen.",["swim"],["swim"]],
 ["mw431","abysskrone","Abysskrone",28,14,11,9,"Abgrundbiss",20,"Sein leuchtendes Gebiss warnt andere Tiere in finsteren Schluchten.",["swim"],[]],
 ["mw441","thalassakron","Thalassakron",29,16,12,9,"Thalassawoge",19,"Durch seinen uralten Panzer gleiten tiefe Strömungen.",["swim"],["swim"]],
 ["mw451","azurwindadler","Azurwindadler",23,9,8,8,"Azurwindflug",16,"Sein blaues Gefieder zeichnet Kreise in den Himmel.",["fly"],[]],
 ["mw452","wolkentempel","Wolkentempel",24,9,9,4,"Wolkenschwall",15,"Seine Wolkenballen wachsen bei warmen Aufwinden.",[],[]],
 ["mw453","voltkronfenn","Voltkronfenn",18,7,8,6,"Voltkronlauf",16,"Die leuchtende Schweifspitze zeigt seine gespeicherte Ladung.",["land"],[]],
 ["mw454","halonimbus","Halonimbus",19,13,7,5,"Halowirbel",18,"Die Ringe über seinem Körper drehen sich im Takt des Windes.",["fly"],["fly"]],
 ["mw455","blitzstachelwespe","Blitzstachelwespe",20,11,8,6,"Blitzstachel",18,"Ihre Flügel summen, wenn sich elektrischer Druck aufbaut.",[],[]],
 ["mw456","winterlangohr","Winterlangohr",21,11,7,8,"Winterkurve",17,"Die langen Ohren nehmen selbst schwache Schneestürme wahr.",["land"],[]],
 ["mw457","donnerhahn","Donnerhahn",22,9,7,8,"Donnerfederstoß",18,"Sein mächtiger Federkamm leuchtet vor jeder Entladung.",[],[]],
 ["mw458","orkanzelle","Orkanzelle",23,9,7,4,"Orkanschlag",16,"Ein Gewitter verdichtet sich in seinem dunklen Wolkenleib.",[],[]],
 ["mw459","himmelsmanta","Himmelsmanta",24,7,6,6,"Segelorkan",16,"Seine breiten Segelflossen nutzen selbst sanfte Aufwinde.",["fly"],[]],
 ["mw460","plasmakernis","Plasmakernis",18,13,6,6,"Kernentladung",15,"Ein dichter Energiering schützt den glänzenden Plasmakern.",[],[]],
 ["mw461","boeenkraehe","Böenkrähe",19,10,7,7,"Böenschneide",16,"Mit seinen langen Federn lenkt er die Luft zwischen Felsen.",["fly"],[]],
 ["mw462","taifunspiris","Taifunspiris",20,10,6,9,"Taifunspindel",15,"Seine kreisenden Windringe lassen Blätter wie Sterne tanzen.",[],[]],
 ["mw463","donnerfangwolf","Donnerfangwolf",21,8,9,8,"Donnerfang",18,"Die Blitzzeichen auf seinem Fell wachsen bei jedem Gewitter.",["land"],["land"]],
 ["mw464","ringquabbel","Ringquabbel",22,8,10,4,"Ringströmung",18,"Seine schwebenden Ringe stabilisieren jede noch so starke Böe.",[],[]],
 ["mw465","spulengarde","Spulengarde",23,12,9,6,"Spulenschock",18,"Der gestreifte Metallpanzer speichert elektrische Ladung.",[],[]],
 ["mw466","schneewolkenspringer","Schneewolkenspringer",24,12,9,6,"Schneewolkentritt",17,"Sein Wolkenschweif hält Spuren im Schnee verborgen.",["land"],[]],
 ["mw467","gewitteraar","Gewitteraar",18,10,9,7,"Gewitterflug",16,"Er lenkt Blitze über die goldenen Spitzen seiner Federn.",["fly"],["fly"]],
 ["mw468","sturmzorn","Sturmzorn",19,10,8,9,"Sturmzündung",16,"Seine düsteren Wolken verdichten sich vor jeder Entladung.",[],[]],
 ["mw469","windkronflosse","Windkronflosse",20,8,8,4,"Windkronstoß",16,"Die langen Flossen steuern ihn elegant durch die Luft.",["fly"],[]],
 ["mw470","auroraplasma","Auroraplasma",21,8,9,5,"Auroraentladung",15,"Ihre schimmernden Tentakel leuchten im Dunkeln violett und blau.",[],[]],
 ["mx0802","voltpanzerhorn","Voltpanzerhorn",22,10,8,7,"Voltpanzerstoß",18,"Goldene Kanten seines Panzers leiten gespeicherte Energie.",["land"],[]],
 ["mx0803","donnergoldgreif","Donnergoldgreif",23,11,10,5,"Goldfederblitz",16,"Seine goldenen Schwingen knistern schon aus großer Entfernung.",["fly"],["fly"]],
 ["mx0804","neonwyrmkoenig","Neonwyrmkönig",24,11,8,8,"Neonspirale",20,"Die goldenen Schuppen speichern Energie zwischen ihren Fugen.",[],[]],
 ["mx0805","funkengigant","Funkengigant",18,13,9,7,"Funkenfaust",17,"Im Brustkern bündelt sich die Kraft zahlreicher Funken.",[],[]],
 ["mx0002","pilzschneckenwacht","Pilzschneckenwacht",19,10,11,9,"Sporenhaus",20,"Das große Waldgehäuse beherbergt leuchtende Pilze.",[],[]],
 ["mx0003","efeuzangenlord","Efeuzangenlord",20,11,8,6,"Efeuzangensturm",19,"Seine verzweigten Hörner sind mit lebenden Ranken umwunden.",["land"],["land"]],
 ["mx0004","bluetenmaehnenkoenig","Blütenmähnenkönig",21,10,7,9,"Blütenmähnenstoß",18,"In seiner roten Blütenmähne sammeln sich warme Sonnenstrahlen.",["land"],[]],
 ["mx0005","mooswurzelgarde","Mooswurzelgarde",22,12,8,9,"Wurzelgarde",20,"Sein alter Holzpanzer keimt nach jedem Regen neu.",[],[]],
 ["mx0006","nussfalterkatze","Nussfalterkatze",23,11,9,6,"Nussflügeltanz",19,"Die glänzenden Flügel der Waldkatze tragen feine Blattmuster.",[],[]],
 ["mx0007","efeupilzwaechter","Efeupilzwächter",24,12,9,9,"Pilzschirmlanze",17,"Sein prächtiger Pilzhut bietet Schutz bei starkem Regen.",[],[]],
 ["mx0008","bluetengeweihfuerst","Blütengeweihfürst",18,11,9,5,"Geweihregen",21,"Die Blüten auf seinem verzweigten Geweih öffnen sich bei Sonnenaufgang.",["land"],[]],
 ["mx0009","wurzelkroetenfuerst","Wurzelkrötenfürst",19,12,11,6,"Wurzelwoge",18,"Sein gewaltiger Blütenrücken zieht seltene Bestäuber an.",[],[]],
 ["mx0010","kleehonigwacht","Kleehonigwacht",20,11,11,9,"Kleehonigwirbel",17,"Ihre Flügel verteilen goldenen Blütenstaub über die Lichtung.",[],[]],
 ["mx0011","lotusgartenpanzer","Lotusgartenpanzer",21,12,11,5,"Lotusgartenschild",20,"Auf seinem Panzer wächst ein geschützter Garten.",[],[]],
 ["mx0012","knospenlangohr","Knospenlangohr",22,11,8,7,"Knospenritt",19,"Seine blattartigen Ohren spüren Bewegungen im Dickicht.",["land"],[]],
 ["mx0013","wurzelraupentitan","Wurzelraupentitan",23,12,7,9,"Raupenwucht",17,"Der dichte Blattpanzer schützt den kräftigen Raupenkörper.",["land"],["land"]],
 ["mx0014","rankenrachen","Rankenrachen",24,11,8,5,"Rankenmaul",20,"Seine gezackte Blüte öffnet sich erst in der Mittagssonne.",[],[]],
 ["mx0102","flirrhornkaiser","Flirrhornkaiser",18,15,12,9,"Flirrhornramme",18,"Der mächtige rote Hornpanzer reflektiert das Licht.",[],[]],
 ["mx0103","fluegelmosaik","Flügelmosaik",19,9,8,8,"Mosaikflattern",17,"Ihre großen Flügel tragen Muster wie geschliffene Glasfenster.",[],[]],
 ["mx0104","netzsichel","Netzsichel",20,11,9,6,"Netzsichelklinge",19,"Ihre langen Fangarme bewegen sich fast geräuschlos.",[],[]],
 ["mx0105","glanzhornregent","Glanzhornregent",21,10,12,9,"Glanzhornstoß",17,"Das metallisch blaue Horn leuchtet unter dem Blätterdach.",[],[]],
 ["mx0106","seidensamtspinne","Seidensamtspinne",22,12,8,8,"Samtseidenfalle",16,"Ihr dichtes Fell schützt empfindliche Seidenfäden.",[],[]],
 ["mx0107","samtmonarch","Samtmonarch",23,12,10,5,"Samtflügelregen",20,"Die dunklen Flügel tragen leuchtende bernsteinfarbene Felder.",[],[]],
 ["mx0108","goldlanzenameise","Goldlanzenameise",24,13,12,9,"Goldlanzenstoß",17,"Ihr fester Chitinpanzer glänzt wie die Rüstung einer Wache.",[],[]],
 ["mx0109","pollenwespenkoenigin","Pollenwespenkönigin",18,13,8,8,"Pollenstachel",20,"Ihr schwerer Hinterleib trägt wertvollen Blütenstaub.",[],[]],
 ["mx0110","seidensichelfuesser","Seidensichelfüßer",19,15,10,5,"Seidensichelrolle",18,"Die beweglichen Chitinsegmente ermöglichen erstaunlich enge Kurven.",[],[]],
 ["mx0111","samtlibellenfuerst","Samtlibellenfürst",20,14,12,9,"Samtlibellenstoß",17,"Seine schillernden Flügel erzeugen rasche Luftwirbel.",[],[]],
 ["mx0112","florpunktritter","Florpunktritter",21,10,8,8,"Florpunktschild",19,"Unter den roten Panzerplatten verbirgt sich ein fester Schutzschild.",[],[]],
 ["mx0113","mosaikisopod","Mosaikisopod",22,9,10,5,"Mosaikpanzerwalze",17,"Mineralartige Platten formen einen nahezu geschlossenen Panzer.",[],[]],
 ["mx0202","glutbasaltriese","Glutbasaltriese",23,10,12,9,"Glutbasaltfaust",19,"In den Rissen seiner Felsfäuste glüht heißes Magma.",[],[]],
 ["mx0203","funkenfeuerkamm","Funkenfeuerkamm",24,9,7,8,"Feuerkammsturz",18,"Sein flammender Federkamm wächst bei jedem Sonnenaufgang.",[],[]],
 ["mx0204","zunderdrakon","Zunderdrakon",18,11,9,5,"Zunderbrand",20,"Die glühenden Schuppen erwärmen selbst kaltes Vulkangestein.",["land"],[]],
 ["mx0205","rauchvulkanpanzer","Rauchvulkanpanzer",19,11,12,8,"Rauchkraterstoß",18,"Der Krater auf seinem Rücken lässt regelmäßig Dampf entweichen.",[],[]],
 ["mx0206","zinnoberphoenix","Zinnoberphönix",20,12,7,8,"Zinnoberflug",16,"Sein Gefieder sieht während des Fluges wie flüssiges Feuer aus.",["fly"],["fly"]],
 ["mx0207","fackelrauchmaehne","Fackelrauchmähne",21,12,9,5,"Rauchmähnensprung",20,"Über seinem Rücken steigen Rauchschleifen aus heißer Luft.",["land"],["land"]],
 ["mx0208","zunderkristallkrabb","Zunderkristallkrabb",22,13,12,8,"Zunderkristallstoß",17,"Die scharfkantigen Glutkristalle schützen seine Zangen.",["land"],["land"]],
 ["mx0209","infernolum","Infernolum",23,13,8,8,"Infernowoge",16,"Die Flammen seines Körpers bilden bei Gefahr einen hohen Kranz.",[],[]],
 ["mx0210","hoellenhornceratops","Höllenhornceratops",24,15,9,5,"Höllenhornstoß",19,"Die drei glühenden Hörner tragen eine schwarze Basaltschicht.",["land"],[]],
 ["mx0211","lavaschmelzwerk","Lavaschmelzwerk",18,14,12,8,"Schmelzwerkfaust",18,"Die Hitze in seinem Brustofen lässt die Metallplatten glühen.",[],["fly"]],
 ["mx0212","magmalangohr","Magmalangohr",19,10,8,8,"Magmasprung",20,"Seine langen Flammenohren bleiben auch nach dem Sprung sichtbar.",["land"],[]],
 ["mx0213","infernostegor","Infernostegor",20,10,10,5,"Infernostachel",18,"Die leuchtenden Rückenplatten geben Wärme an die Nacht ab.",["land"],[]],
 ["mx0302","achatkristallfenn","Achatkristallfenn",21,10,11,8,"Achatkristallsprung",20,"Blaue Kristalle wachsen dicht entlang seines Rückens.",["land"],[]],
 ["mx0303","granitammonarch","Granitammonarch",22,9,7,8,"Ammonitwalze",19,"Sein spiraliges Gesteinsgehäuse wird von kräftigen Armen getragen.",["land"],["land"]],
 ["mx0304","opalhainkoloss","Opalhainkoloss",23,11,9,5,"Opalhainramme",16,"Auf seinem felsigen Rücken wachsen kleine Bäume.",["land"],[]],
 ["mx0305","marmorprismenblob","Marmorprismenblob",24,11,11,8,"Marmorprismenstoß",19,"Sein klarer Kristall leitet Licht durch den weichen Mineralkörper.",[],[]],
 ["mx0306","achatceratops","Achatceratops",18,12,7,7,"Achatramme",17,"Sein schwerer Steinpanzer schützt die drei gewaltigen Hörner.",["land"],[]],
 ["mx0307","quarzsonnenaar","Quarzsonnenaar",19,12,9,5,"Quarzsonnenflug",21,"Die goldenen Steinfedern glänzen im Sonnenlicht.",["fly"],[]],
 ["mx0308","fossilstollenmaul","Fossilstollenmaul",20,14,12,8,"Stollenbohrer",18,"Die geschliffenen Krallen brechen harte Mineraladern auf.",[],[]],
 ["mx0309","kieselrunenkreis","Kieselrunenkreis",21,13,7,7,"Kieselrunenwucht",16,"Die schwebenden Steine drehen sich um einen leuchtenden Kern.",[],[]],
 ["mx0310","obsidiankristalligel","Obsidiankristalligel",22,15,9,5,"Kristalligelrolle",19,"Die dichten violetten Kristallstacheln wachsen über Nacht nach.",[],[]],
 ["mx0311","quarzschlangenlord","Quarzschlangenlord",23,9,12,8,"Quarzspiralschlag",18,"Seine blauen Kristallschuppen bilden bewegliche Ringe.",[],[]],
 ["mx0312","onyxamethystpanzer","Onyxamethystpanzer",24,10,7,7,"Amethystschild",16,"Auf dem mächtigen Steinpanzer wachsen violette Kristalle.",["land"],["land"]],
 ["mx0313","schieferfossilrex","Schieferfossilrex",19,10,9,9,"Fossilrachen",19,"Die alten Knochen sind durch mineralische Kraft verbunden.",[],[]],
 ["mx0314","kristallrunenhueter","Kristallrunenhüter",19,11,12,8,"Runenkristallstoß",17,"In seiner sandfarbenen Hülle pulsiert ein geheimnisvolles Runenlicht.",[],[]],
];
const ALL_CLASSIC_EVOLUTIONS=[...CLASSIC_EVOLUTIONS,...CLASSIC_EVOLUTIONS_2,...CLASSIC_EVOLUTIONS_3];
const classicEvolutionIds=new Set(ALL_CLASSIC_EVOLUTIONS.map(row=>row[1]));
function registerClassicEvolution([from,id,name,level,hp,attack,defense,move,power,dex],art){
 const base=SPECIES[from];
 base.evolve={into:id,level};
 SPECIES[id]={name,type:base.type,hp,attack,defense,move,power,from,minLevel:level,dex,
  ...(base.night?{night:true}:{}),...(base.fishOnly?{fishOnly:true}:{}),...(base.rare?{rare:true}:{}),...art};
 ORDER.push(id);
}
for(const row of [...CLASSIC_EVOLUTIONS,...CLASSIC_EVOLUTIONS_2])registerClassicEvolution(row);

// Fusion recipe species, exclusive to the fusion workshop.
SPECIES.gluthain={name:'Gluthain',type:'Feuer',hp:12,attack:12,defense:9,move:'Gluthain-Zorn',power:23,minLevel:15,fusionOnly:true,rare:true,dex:'Hainfenn und Glutdrak vereinen ihre Kräfte zu einem Drachen, dessen goldene Zweige in ewiger Glut brennen.'};
ORDER.push('gluthain');
// Append after Gluthain: never move existing bestiary indices. World art uses one lazy 96px atlas.
CLASSIC_EVOLUTIONS_3.forEach((row,tile)=>registerClassicEvolution(row,{atlas:36,tile}));
// Meteor wave 2 is appended, so existing bestiary numbers and species IDs remain stable.
const SPACE_2=typeof module!=='undefined'&&module.exports?require('./expansion-space-2.js'):(root.MWSpaceSpecies2||{});
for(const [id,sp] of Object.entries(SPACE_2)){SPECIES[id]=sp;ORDER.push(id);}
// Seven ancient legendary lineages: only the original form appears in the wild.
const ANCIENTS=typeof module!=='undefined'&&module.exports?require('./expansion-ancients.js'):(root.MWAncientSpecies||{});
for(const [id,sp] of Object.entries(ANCIENTS)){SPECIES[id]=sp;ORDER.push(id);if(!sp.from)MEGA[id]=sp;}
const MYTHS=typeof module!=='undefined'&&module.exports?require('./expansion-mythical.js'):(root.MWMythicalSpecies||{});
for(const [id,sp] of Object.entries(MYTHS)){SPECIES[id]=sp;ORDER.push(id);}
const MYTHICAL=ORDER.filter(id=>SPECIES[id].mythical);
const LEGENDARY=ORDER.filter(id=>SPECIES[id].legendary);
const ELITE=ORDER.filter(id=>SPECIES[id].elite);
/* Reittiere: finale Formen. Bisherige Reittiere behalten ihre Fähigkeit auch nach dem Entwicklungs-Update. */
const MOUNTS={
 land:['hainfenn','glutdrak','glutkeiler','rindenbaer','felsbock','raureiffuchs','kieselkatz','tannengroll','brandmarder','quarzgeweih','gletscherluchs','hagelhirsch','blitzlaeufer','nachtgalopp','granitkoloss'],
 swim:['blubbon','wellenhai','gletscherrobbe','kaiserpingeis','flutkoala','perlwyrm','riffpanzer','schollenwyrm'],
 fly:['sturmfalke','mondflatter','funkenfalter','glutdrak','fahnenwyrm','prismagreif','sonnenphoenix','felswyvern','polarwyrm','donnerrabe','kosmowacht','nachtgalopp']
};
// New mounts are selected anatomically, not by a name heuristic (e.g. the
// wingless Lavadrakon stays on land; the Abgrundlaterne is a fish).
for(const [from,id,,,,,,,,,mount,oldMounts] of ALL_CLASSIC_EVOLUTIONS){
 for(const kind of (Array.isArray(mount)?mount:mount?[mount]:[]))if(!MOUNTS[kind].includes(id))MOUNTS[kind].push(id);
 // Compatibility: a player must not lose the ability to ride a previously obtained base.
 for(const kind of oldMounts||[])if(!MOUNTS[kind].includes(from))MOUNTS[kind].push(from);
}
/* Automatische Reittiere für alle weiteren voll entwickelten Weedmons (nach Name & Typ) */
(function autoMounts(){
 const evolving=new Set();for(const id of ORDER){const s=SPECIES[id];if(s.from)evolving.add(s.from);if(s.evolve)evolving.add(id);}
 const LAND=/(fenn|drak|drach|keiler|eber|bär|baer|bock|fuchs|katz|groll|marder|geweih|luchs|hirsch|läufer|galopp|löwe|mähn|wolf|wuff|hund|tiger|mammut|fant|rhino|nashorn|yeti|stier|büffel|minotaur|kirin|kitz|reh$|widder|stegor|saur|ceratops|dachs|pangolin|panda|kamel|ross|hengst|fennek|pranke|koloss|kolossis|kolossor)/i;
 const SWIM=/(hai|wal$|wal[^dl]|robbe|rochen|pingu|pingeis|otter|krake|nautil|narw|hippo|wyrm|drachen|drakon|naga|hydra|levia|flosse|seeschlange|basilisk|kavalier|koala|panzer|schild|koloss|titan|mantavex|thalassor|nepturax|octavyr)/i;
 const FLY=/(falke|falk$|greif|phönix|phoenix|wyvern|rabe|kauz|eule|adler|geier|sperber|kranich|reiher|fasan|schwinge|segler|feder|flatter|aar$|avis|drak|drach|drakon|wyrm|kirin)/i;
 const add=(k,id)=>{if(!MOUNTS[k].includes(id))MOUNTS[k].push(id);};
 add('land','mx1454'); // Sonnenaraar: fliegen und reiten
 for(const id of ORDER){
  const s=SPECIES[id];if(!s||s.boss||evolving.has(id)||classicEvolutionIds.has(id)||SPACE_2[id]||ANCIENTS[id]||MYTHS[id])continue;const n=s.name,t=s.type;
  if(!s.fishOnly&&t!=='Wasser'&&t!=='Insekt'&&LAND.test(n)&&!/(wyrm|naga|schwinge|segler|flosse)/i.test(n))add('land',id);
  if((t==='Wasser'||(t==='Eis'&&/(robbe|pingu|wal|hai|flosse|rochen)/i.test(n)))&&SWIM.test(n))add('swim',id);
  if(!s.fishOnly&&(t==='Luft'||t==='Feuer'||t==='Elektro'||t==='Eis'||t==='Natur'||t==='Stein')&&FLY.test(n)&&!(t!=='Luft'&&/wyrm/i.test(n)&&t!=='Feuer'&&t!=='Eis'))add('fly',id);
  if(!s.fishOnly&&t==='Luft'&&/(falter|motte|flitz|geist|titan|krone)/i.test(n)&&s.hp>=7)add('fly',id);
 }
})();
const FLY_BADGES=4;
function mountTypes(id){return Object.keys(MOUNTS).filter(k=>MOUNTS[k].includes(id));}
function mountsOf(state){
 const team=state.team.filter(m=>m.hp>0),pick=k=>team.find(m=>MOUNTS[k].includes(m.species))||null;
 return {land:pick('land'),swim:pick('swim'),fly:pick('fly'),flyUnlocked:(state.badges||[]).length>=FLY_BADGES,badges:(state.badges||[]).length};
}
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const isSpecies=k=>has(SPECIES,k);
const STARTERS=Object.keys(SPECIES).filter(id=>SPECIES[id].starter);
const WILD=Object.keys(SPECIES).filter(id=>!SPECIES[id].starter&&!SPECIES[id].from&&!SPECIES[id].boss&&!SPECIES[id].meteorOnly&&!SPECIES[id].fusionOnly&&!SPECIES[id].mythical);
const NIGHT=['schattling','mondflatter','daemmerflaum','glimmraupe','schattling','mondflatter','irrlicht','irrlicht','mondkauz','nimbusgeist','nebelpilz'];
// Keep the original item IDs and stone: keys for existing saves.
// ID, attack, element, fruit, power, price, optional status and chance in percent.
const fruitEffects={burn:'Verbrennung',freeze:'Einfrieren',poison:'Vergiftung',paralyze:'Lähmung'};
const COMBAT_STONES=Object.fromEntries([
 ["kampfglut","Glutfächer","Feuer","🍒",22,200,"burn",20],
 ["kampfsonne","Sonnenlanze","Feuer","🍒",30,420,"burn",12],
 ["fruchtaschenpeitsche","Aschenpeitsche","Feuer","🍒",16,150,"burn",40],
 ["fruchtlavapuls","Lavapuls","Feuer","🍒",26,280],
 ["fruchtsengspirale","Sengspirale","Feuer","🍒",24,360,"burn",25],
 ["fruchtvulkankrone","Vulkankrone","Feuer","🍒",34,540],
 ["kampfwelle","Strömungsklinge","Wasser","🫐",22,200],
 ["kampftiefe","Tiefenbrecher","Wasser","🫐",30,420],
 ["fruchtnebelnetz","Nebelnetz","Wasser","🫐",16,150,"paralyze",40],
 ["fruchtbrandungshieb","Brandungshieb","Wasser","🫐",26,280],
 ["fruchtpolarsog","Polarsog","Wasser","🫐",24,360,"freeze",15],
 ["fruchtflutkatapult","Flutkatapult","Wasser","🫐",34,540],
 ["kampfranke","Dornenfächer","Natur","🍏",22,200,"poison",20],
 ["kampfblume","Blütenorkan","Natur","🍏",30,420],
 ["fruchtnesselgriff","Nesselgriff","Natur","🍏",16,150,"paralyze",40],
 ["fruchtwurzelhammer","Wurzelhammer","Natur","🍏",26,280],
 ["fruchtsporenmond","Sporenmond","Natur","🍏",24,360,"poison",25],
 ["fruchturwaldzorn","Urwaldzorn","Natur","🍏",34,540],
 ["kampfstachel","Chitinsalve","Insekt","🍓",22,200,"poison",20],
 ["kampfkokon","Seidenklinge","Insekt","🍓",30,420],
 ["fruchttaumelstaub","Taumelstaub","Insekt","🍓",16,150,"paralyze",40],
 ["fruchtpanzersaege","Panzersäge","Insekt","🍓",26,280],
 ["fruchtgiftspirale","Giftspirale","Insekt","🍓",24,360,"poison",25],
 ["fruchthornissenheer","Hornissenheer","Insekt","🍓",34,540],
 ["kampfkristall","Quarzhieb","Stein","🥥",22,200],
 ["kampfberg","Obsidianbrecher","Stein","🥥",30,420],
 ["fruchtbernsteinfalle","Bernsteinfalle","Stein","🥥",16,150,"paralyze",40],
 ["fruchtbasaltfaust","Basaltfaust","Stein","🥥",26,280],
 ["fruchtmagmasplitter","Magmasplitter","Stein","🥥",24,360,"burn",25],
 ["fruchtkontinentalbruch","Kontinentalbruch","Stein","🥥",34,540],
 ["kampfwind","Windspalter","Luft","🍐",22,200],
 ["kampfsturm","Himmelslanze","Luft","🍐",30,420],
 ["fruchtgewitterboee","Gewitterböe","Luft","🍐",16,150,"paralyze",40],
 ["fruchtorkansichel","Orkansichel","Luft","🍐",26,280],
 ["fruchtfrostaufwind","Frostaufwind","Luft","🍐",24,360,"freeze",15],
 ["fruchthimmelsriss","Himmelsriss","Luft","🍐",34,540],
 ["kampffunke","Funkenlanze","Elektro","🍋",22,200,"paralyze",20],
 ["kampfblitz","Gewitterkrone","Elektro","🍋",30,420,"paralyze",12],
 ["fruchtimpulsnetz","Impulsnetz","Elektro","🍋",16,150,"paralyze",40],
 ["fruchtvoltpranke","Voltpranke","Elektro","🍋",26,280],
 ["fruchtplasmabrand","Plasmabrand","Elektro","🍋",24,360,"burn",25],
 ["fruchtdonnernova","Donnernova","Elektro","🍋",34,540],
 ["kampffrost","Reifklinge","Eis","🍇",22,200,"freeze",15],
 ["kampfgletscher","Gletschersalve","Eis","🍇",30,420,"freeze",10],
 ["fruchtraureifkuss","Raureifkuss","Eis","🍇",16,150,"freeze",25],
 ["fruchteisspeerregen","Eisspeerregen","Eis","🍇",26,280],
 ["fruchtwinterbann","Winterbann","Eis","🍇",24,360,"freeze",15],
 ["fruchtlawinenkrone","Lawinenkrone","Eis","🍇",34,540],
 ["fruchtkometenfaust","Kometenfaust","Neutral","🍑",25,250],
 ["fruchtkometenschleuder","Kometenschleuder","Neutral","🍑",33,520]
].map(([id,name,type,icon,power,price,status,percent])=>{
 const move={key:'stone:'+id,name,type,power,level:1,stone:true};
 if(status)Object.assign(move,{status,chance:percent/100});
 const effect=status?', '+percent+' % '+fruitEffects[status]:'';
 return [id,{name:'Frucht · '+name,icon,price,kind:'combatStone',move,
  text:'Lehrt '+name+' ('+type+', Stärke '+power+effect+'). Einmalig nutzbar.'}];
}));
const COMBAT_STONE_IDS=Object.freeze(Object.keys(COMBAT_STONES));
const ITEMS={
 ...COMBAT_STONES,
 potion:{name:'Heiltrank',price:15,text:'Heilt 25 KP.',icon:'✚',kind:'heal',heal:25},
 hyperpotion:{name:'Hypertrank',price:28,text:'Heilt 60 KP.',icon:'✚',kind:'heal',heal:60},
 superpotion:{name:'Supertrank',price:40,text:'Heilt alle KP.',icon:'✚',kind:'heal',heal:9999},
 revive:{name:'Beleber',price:50,text:'Weckt ein erschöpftes Weedmon mit halben KP auf.',icon:'✦',kind:'revive'},
 burnheal:{name:'Brandsalbe',price:6,text:'Heilt Verbrennungen.',icon:'❖',kind:'status',cures:'burn'},
 poisonheal:{name:'Gegengift',price:6,text:'Heilt Vergiftungen.',icon:'❖',kind:'status',cures:'poison'},
 iceheal:{name:'Auftauer',price:6,text:'Taut eingefrorene Weedmons auf.',icon:'❖',kind:'status',cures:'freeze'},
 paraheal:{name:'Lähmungsspray',price:6,text:'Heilt Lähmungen.',icon:'❖',kind:'status',cures:'paralyze'},
 stone:{name:'Fangstein',price:12,text:'Fängt geschwächte wilde Weedmons.',icon:'◆'},
 superstone:{name:'Superstein',price:35,text:'Deutlich höhere Fangchance.',icon:'◈'},
 antidote:{name:'Gegenmittel',price:10,text:'Heilt jeden Statuseffekt.',icon:'❖',kind:'status',cures:'all'},
 sternsplitter:{name:'Sternensplitter',price:0,text:'Funkelt aus einem Meteor. Wanderer Nox tauscht 5 Stück gegen ein Sternen-Ei.',icon:'✧',secret:true},
 sternbonbon:{name:'Sternbonbon',price:450,text:'Ein Weedmon steigt sofort 1 Level auf.',icon:'★',kind:'level',secret:true},
 freundkeks:{name:'Freundschaftskeks',price:180,text:'Stärkt die Freundschaft deutlich (+40).',icon:'🍪',kind:'friend',secret:true}
};
/* ---------- Geheimnisvoller Händler (nur nachts) ---------- */
const NIGHT_STOCK=['sternbonbon','freundkeks','stone','superstone','superpotion','revive'];
const EGG_PRICE=900,EGG_STEPS=350,EGG_MAX=3;
function eggPool(){return ORDER.filter(id=>{const s=SPECIES[id];return !s.boss&&!s.starter&&!s.fishOnly&&!s.from&&!s.mega&&!s.meteorOnly&&!s.fusionOnly&&!s.legendLine&&!s.mythical;});}
/* Sternschnuppen: Weltraum-Weedmons und Sternen-Ei */
const STAR_EGG_COST=5;
// Nur die eigens gemachten Weltraum-Weedmons (meteorOnly) kommen aus Meteoren – sonst nirgends.
function meteorPool(){if(!meteorPool.c)meteorPool.c=ORDER.filter(id=>SPECIES[id].meteorOnly);return meteorPool.c;}
function spaceWild(level,random=Math.random){
 const lvl=Math.max(1,level),all=meteorPool(),eligible=all.filter(id=>(SPECIES[id].minLevel||1)<=lvl);
 const list=eligible.length?eligible:all.filter(id=>!SPECIES[id].from);
 const normal=list.filter(id=>!SPECIES[id].elite&&!SPECIES[id].legendary),elite=list.filter(id=>SPECIES[id].elite),legend=list.filter(id=>SPECIES[id].legendary);
 const pick=(ids,r)=>ids[Math.min(ids.length-1,Math.floor(r*ids.length))];
 let r=Math.max(0,Math.min(.999999999,random()));
 if(legend.length&&r<.02)return pick(legend,r/.02);if(legend.length)r=(r-.02)/.98;
 if(elite.length&&r<.10)return pick(elite,r/.10);if(elite.length)r=(r-.10)/.90;
 return pick(normal.length?normal:list,r);
}
function starEgg(state,random=Math.random){
 if(state.eggs.length>=EGG_MAX||(state.items.sternsplitter||0)<STAR_EGG_COST)return false;
 const pool=meteorPool().filter(id=>!SPECIES[id].from&&!SPECIES[id].legendary),list=pool.length?pool:meteorPool();
 state.items.sternsplitter-=STAR_EGG_COST;state.eggs.push({id:Date.now()%1e9+Math.floor(random()*1000),species:list[Math.floor(random()*list.length)],steps:EGG_STEPS,shiny:random()<0.3});return true;
}
function buyEgg(state,random=Math.random){
 if(state.eggs.length>=EGG_MAX||state.gold<EGG_PRICE)return false;
 const pool=eggPool();state.gold-=EGG_PRICE;
 state.eggs.push({id:Date.now()%1e9+Math.floor(random()*1000),species:pool[Math.floor(random()*pool.length)],steps:EGG_STEPS,shiny:random()<0.08});
 return true;
}
function eggStep(state){
 const hatched=[];
 for(const e of state.eggs){e.steps--;if(e.steps<=0){const mon=recruit(state,e.species,5);if(e.shiny){mon.shiny=true;if(!state.shinies.includes(e.species))state.shinies.push(e.species);}mon.friend=120;hatched.push(mon);}}
 if(hatched.length){state.eggs=state.eggs.filter(e=>e.steps>0);state.stats.eggs=(state.stats.eggs||0)+hatched.length;}
 return hatched;
}
/* ---------- Fotografen-Aufträge ---------- */
const PHOTO_SPECIALS=[
 {id:'night',text:'ein Weedmon bei Nacht',check:p=>p.night&&p.species.length>0},
 {id:'multi',text:'zwei verschiedene Weedmons auf einem Bild',check:p=>p.species.length>=2},
 {id:'rain',text:'ein Weedmon bei Regen, Gewitter oder Schnee',check:p=>['Regen','Gewitter','Schnee'].includes(p.weather)&&p.species.length>0},
 {id:'three',text:'drei verschiedene Weedmons auf einem Bild',check:p=>p.species.length>=3}
];
function photoJobs(state,day){
 const h=n=>bountyHash('foto~'+day+'~'+n),jobs=[];
 const seen=state.seen.filter(id=>SPECIES[id]&&!SPECIES[id].boss&&!SPECIES[id].fishOnly&&!SPECIES[id].mythical),pool=seen.length?seen:eggPool();
 const sp=pool[h(1)%pool.length];
 jobs.push({key:day+'~a',kind:'species',species:sp,text:'ein wildes '+SPECIES[sp].name,reward:60+h(4)%60,item:'hyperpotion'});
 const ty=TYPES[h(2)%TYPES.length];
 jobs.push({key:day+'~b',kind:'type',type:ty,text:'ein wildes Weedmon vom Typ '+ty,reward:80+h(5)%50,item:'superstone'});
 const sx=PHOTO_SPECIALS[h(3)%PHOTO_SPECIALS.length];
 jobs.push({key:day+'~c',kind:'special',special:sx.id,text:sx.text,reward:150+h(6)%80,item:'freundkeks'});
 for(const j of jobs)j.done=state.photoDone.includes(j.key);
 return jobs;
}
function photoFits(job,photo){
 if(!photo||!Array.isArray(photo.species))return false;
 if(job.kind==='species')return photo.species.includes(job.species);
 if(job.kind==='type')return photo.species.some(id=>SPECIES[id]&&SPECIES[id].type===job.type);
 const sx=PHOTO_SPECIALS.find(x=>x.id===job.special);return !!sx&&sx.check(photo);
}
function completePhotoJob(state,job){
 if(state.photoDone.includes(job.key))return false;
 state.photoDone.push(job.key);state.photoDone=state.photoDone.slice(-60);
 state.gold+=job.reward;state.items[job.item]=Math.min(ITEM_MAX,(state.items[job.item]||0)+1);state.stats.photojobs=(state.stats.photojobs||0)+1;return true;
}
/* Cosmetic hero outfits. Prices are one-time, in ordinary earned Taler only. */
const HERO_SKINS=Object.freeze({
 neon:{name:'Neon Scout',price:0,desc:'Dunkle Jacke mit mintgrünen Details.'},
 explorer:{name:'Smaragd-Entdecker',price:350,desc:'Grüne Kapuzenjacke und goldene Akzente.'},
 ranger:{name:'Waldläufer',price:600,desc:'Abenteurermantel, Schal und Lederrucksack.'},
 ember:{name:'Glutläufer',price:450,badges:0,desc:'Feuerrote Jacke, goldene Glutdetails und Schal.',rider:['#25151c','#72242b','#be4335','#25151c','#f9ba57']},
 tidewalker:{name:'Gezeitenläufer',price:500,badges:0,desc:'Ozeanblaue Jacke mit goldenen Wellen-Details.',rider:["#19242c", "#26577a", "#378ac6", "#19242c", "#f9ba57"]},
 sakura:{name:'Kirschblüte',price:550,badges:0,desc:'Rosa Blütenjacke mit goldenem Schal.',rider:["#3d2631", "#8a355f", "#c4588e", "#3d2631", "#f9ba57"]},
 chocomint:{name:'Schoko-Minze',price:400,badges:0,desc:'Schokobraune Jacke mit leuchtenden Minzstreifen.',rider:["#28150f", "#512f24", "#835445", "#25120b", "#bd9b42"]},
 mossguard:{name:'Mooshüter',price:700,badges:0,desc:'Moosgrüner Wandermantel mit Lederrucksack.',rider:["#131b14", "#254027", "#467d4b", "#0f1410", "#62bf6a"]},
 shadowgold:{name:'Schattengold',price:950,badges:0,desc:'Schwarze Jacke mit glänzenden Goldakzenten.',rider:["#100f11", "#27242f", "#3f394c", "#100f11", "#f9d557"]},
 nightblade:{name:'Nachtklinge',price:850,badges:2,desc:'Violette Schattenrüstung mit Stirnband und kurzem Mantel.',rider:['#17172b','#302747','#564b83','#17172b','#c5a5ff']},
 frostguard:{name:'Frostwächter',price:1250,badges:4,desc:'Kristallblaue Rüstung, Eisdiadem und Frostumhang.',rider:['#243c54','#4a7796','#91bbd2','#213a51','#ceeafa']},
 emeraldknight:{name:'Smaragdritter',price:1800,badges:6,desc:'Smaragdgrüne Plattenrüstung mit goldenen Kriegerdetails.',rider:['#233e2e','#236b4c','#42ae76','#142f2b','#f1ca68']},
 sungarde:{name:'Sonnengarde',price:2600,badges:8,desc:'Goldrüstung, Sonnenkrone und roter Ehrenmantel.',rider:['#583923','#976227','#daa94d','#4b3023','#fff0a6']},
 starwarden:{name:'Sternenfürst',price:3600,badges:12,desc:'Kosmische Rüstung, goldene Sternenkrone und königlicher Umhang.',rider:['#1e2449','#343c76','#6b69b4','#171d37','#f4d184']}
});
const isHeroSkin=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(HERO_SKINS,id);
function heroSkin(state){return isHeroSkin(state?.heroSkin)&&state?.ownedSkins?.includes(state.heroSkin)?state.heroSkin:'neon';}
function skinAsset(id,gender,preview=false){return 'assets/heroes/'+(isHeroSkin(id)?id:'neon')+'-'+(gender==='w'?'w':'m')+(preview?'-preview':'')+'.png';}
function equipSkin(state,id){if(!isHeroSkin(id)||!Array.isArray(state.ownedSkins)||!state.ownedSkins.includes(id))return false;state.heroSkin=id;return true;}
function skinBadgeCount(state){return new Set((Array.isArray(state?.badges)?state.badges:[]).filter(b=>b&&typeof b.key==='string').map(b=>b.key)).size;}
function skinUnlocked(state,id){return isHeroSkin(id)&&skinBadgeCount(state)>=(HERO_SKINS[id].badges||0);}
function buySkin(state,id){
 if(!skinUnlocked(state,id)||!Array.isArray(state.ownedSkins)||state.ownedSkins.includes(id))return false;
 const price=HERO_SKINS[id].price;if(!Number.isFinite(state.gold)||state.gold<price)return false;
 state.gold-=price;state.ownedSkins.push(id);state.heroSkin=id;return true;
}
const KEY='mw-monsters-v1';
const MAX_TEAM=6, REFILL=10, GIFT=3;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const maxHP=(id,level)=>20+level*5+SPECIES[id].hp;
const MAX_LEVEL=250;
const threshold=level=>12+level*10;
/* ---------- Wesen & Freundschaft ---------- */
const NATURES={
 mutig:{name:'Mutig',icon:'🔥',text:'Macht 10 % mehr Schaden.'},
 vorsichtig:{name:'Vorsichtig',icon:'🛡️',text:'Nimmt 10 % weniger Schaden.'},
 lernbegierig:{name:'Lernbegierig',icon:'📚',text:'Bekommt 15 % mehr EP.'},
 verfressen:{name:'Verfressen',icon:'🍓',text:'Heiltränke wirken 30 % stärker.'},
 anhaenglich:{name:'Anhänglich',icon:'🤝',text:'Freundschaft wächst doppelt so schnell.'},
 frech:{name:'Frech',icon:'😜',text:'Löst Zustände bei Gegnern öfter aus.'},
 gelassen:{name:'Gelassen',icon:'🍃',text:'Zustände machen ihm weniger aus.'},
 glueckspilz:{name:'Glückspilz',icon:'🍀',text:'Findet nach Siegen manchmal Taler.'}
};
const NATURE_IDS=Object.keys(NATURES);
const FRIEND_MAX=255;
const FRIEND_TIERS=[[0,'Fremd','schaut dich vorsichtig an.'],[50,'Vertraut','wedelt kurz und schaut zu dir hoch.'],[100,'Freunde','hüpft fröhlich um dich herum.'],[150,'Gute Freunde','schmiegt sich an dich. ♪'],[200,'Beste Freunde','strahlt vor Freude und weicht dir nicht von der Seite! ♥']];
const SPECIAL_MOVES={Natur:'Herzensblüte',Feuer:'Herzensglut',Wasser:'Herzenswelle',Insekt:'Herzensschwarm',Stein:'Herzensfels',Luft:'Herzenssturm',Elektro:'Herzensblitz',Eis:'Herzensfrost'};
function seedNature(id,species){let h=(id*2654435761)>>>0;for(const ch of species)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return NATURE_IDS[h%NATURE_IDS.length];}
function natureOf(mon){return NATURES[mon.nature]?mon.nature:seedNature(mon.id|0,mon.species);}
function friendTier(mon){const f=mon.friend|0;let t=0;FRIEND_TIERS.forEach((x,i)=>{if(f>=x[0])t=i;});return t;}
function befriend(mon,amount){
 if(!mon||mon.id<=0)return 0;
 const add=amount>0&&natureOf(mon)==='anhaenglich'?amount*2:amount,old=friendTier(mon);
 mon.friend=clamp((mon.friend|0)+add,0,FRIEND_MAX);
 if(old<4&&friendTier(mon)>=4)fillMoveSlots(mon,[specialMove(mon)]);
 return friendTier(mon)>old?friendTier(mon):0;
}
/* ---------- Individuelle Kampfmeisterschaft, Auren und Nachtmarkt ---------- */
const PRESTIGE_LEVELS=Object.freeze([25,50,75,100,125]);
const PRESTIGE_TITLES=Object.freeze(["Bronze","Silber","Gold","Platin","Astral"]);
function prestigeInfo(m){const rank=clamp(Number.isInteger(m?.prestige)?m.prestige:0,0,PRESTIGE_LEVELS.length),need=PRESTIGE_LEVELS[rank]||0,progress=rank===PRESTIGE_LEVELS.length?0:clamp(Number.isInteger(m?.prestigeWins)?m.prestigeWins:0,0,need);return {rank,title:rank?PRESTIGE_TITLES[rank-1]:"Kein Prestige",need,progress,bonus:rank*2,ready:m?.level===MAX_LEVEL&&need>0&&progress>=need};}
function claimPrestige(state,id){const f=findMon(state,id);if(!f)return false;const p=prestigeInfo(f.mon);if(!p.ready)return false;f.mon.prestige=p.rank+1;f.mon.prestigeWins=0;return true;}
function recordPrestige(mon,enemyLevel){const p=prestigeInfo(mon);if(mon.level!==MAX_LEVEL||!p.need||p.ready||!Number.isInteger(enemyLevel)||enemyLevel<200)return false;mon.prestigeWins=Math.min(p.need,p.progress+1);return mon.prestigeWins===p.need;}
const MASTERY_TIERS=Object.freeze([{wins:0,title:'Neuling'},{wins:10,title:'Kampferprobt'},{wins:25,title:'Duellant'},{wins:50,title:'Veteran'},{wins:100,title:'Meister'},{wins:250,title:'Legende'},{wins:500,title:'Unsterblicher Champion'}]);
const AURAS=Object.freeze({
 flame:{kind:'flame',name:'Inferno',icon:'🔥',color:'#ff6a38',accent:'#ffd06f',wins:10,desc:'Aufsteigende Glutpartikel'},
 bolt:{kind:'bolt',name:'Blitzsturm',icon:'⚡',color:'#62d7ff',accent:'#fff2a1',wins:25,desc:'Elektrische Lichtblitze'},
 frost:{kind:'frost',name:'Frostkrone',icon:'❄',color:'#83e9ff',accent:'#effdff',wins:50,desc:'Funkelnde Eiskristalle'},
 galaxy:{kind:'galaxy',name:'Galaxie',icon:'✧',color:'#a279ff',accent:'#ff8deb',wins:100,desc:'Kreisende Sternenpartikel'},
 emerald:{kind:'emerald',name:'Smaragd',icon:'◆',color:'#23e39c',accent:'#d7ff98',wins:250,desc:'Smaragdgrüne Lichtfunken'},
 solar:{kind:'solar',name:'Sonnenkrone',icon:'☀',color:'#ffce55',accent:'#fff7db',wins:500,desc:'Goldene Lichtkrone'},
 prestige:{kind:'solar',name:'Astralkrone',icon:'✧',color:'#f1a8ff',accent:'#fff6c1',prestige:true,desc:'Strahlende Krone für Prestige-Weedmons'},
 shadow:{kind:'shadow',name:'Schattenriss',icon:'☾',color:'#8d62f1',accent:'#ec64cd',market:true,desc:'Violette Schattenenergie'}
});
const masteryWins=m=>clamp(Number.isInteger(m?.mastery)?m.mastery:0,0,1000000);
function masteryInfo(m){const wins=masteryWins(m);let i=0;while(i+1<MASTERY_TIERS.length&&wins>=MASTERY_TIERS[i+1].wins)i++;return {wins,title:MASTERY_TIERS[i].title,tier:i,next:MASTERY_TIERS[i+1]||null};}
function recordMastery(state,id,enemyLevel){const f=findMon(state,id);if(!f)return null;const m=f.mon,old=masteryInfo(m);if(old.wins>=1000000)return null;m.mastery=old.wins+1;const prestigeReady=recordPrestige(m,enemyLevel);const info=masteryInfo(m);return {mon:m,info,prestigeReady,rankUp:info.tier>old.tier,aura:Object.keys(AURAS).find(k=>AURAS[k].wins===info.wins)||null};}
function auraUnlocked(state,m,id){if(typeof id!=='string'||!Object.prototype.hasOwnProperty.call(AURAS,id)||!m)return false;const a=AURAS[id];return a.prestige?prestigeInfo(m).rank>0:a.market?state.market?.shadow===true:masteryWins(m)>=a.wins;}
function auraFor(state,m){return m&&auraUnlocked(state,m,m.aura)?AURAS[m.aura]:null;}
function equipAura(state,id,aura){const f=findMon(state,id);if(!f)return false;if(aura==='none'){delete f.mon.aura;return true;}if(!auraUnlocked(state,f.mon,aura))return false;f.mon.aura=aura;return true;}
const MARKET_BADGES=4;
const MARKET_STOCK=Object.freeze({
 shadow:{name:'Schattenriss-Aura',icon:'☾',price:2800,desc:'Einmaliger Freischaltkauf für alle deine Weedmons.'},
 eliteegg:{name:'Versiegeltes Elite-Ei',icon:'🥚',price:4200,desc:'Ein seltenes Elite-Weedmon, 15 % Holo-Chance. Keine Meteor-, Fusions- oder legendären Arten.'},
 starbundle:{name:'Sternen-Vorrat',icon:'★',price:1500,items:{sternbonbon:4},desc:'4× Sternbonbon'},
 diamondbundle:{name:'Diamantpaket',icon:'◆',price:260,items:{superstone:15},desc:'15× Superstein'},
 bondbundle:{name:'Treuebundle',icon:'♥',price:260,items:{freundkeks:5},desc:'5× Freundschaftskeks'},
 rescuebundle:{name:'Rettungspaket',icon:'✚',price:280,items:{revive:5,superpotion:5},desc:'5× Beleber, 5× Supertrank'}
});
function marketNight(now=Date.now()){if(!Number.isFinite(now)||now<0)return null;const h=(now/60000)%24;return h>=20||h<5?Math.floor((now/60000+4)/24):null;}
function marketOffers(state,now=Date.now()){
 const night=marketNight(now);if(night===null||badgeCount(state)<MARKET_BADGES||night<(state.market?.night??-1))return [];
 const rot=['starbundle','diamondbundle','bondbundle','rescuebundle'],offset=night%rot.length;
 return ['shadow','eliteegg',rot[offset],rot[(offset+1)%rot.length]].map(id=>({id,...MARKET_STOCK[id],sold:id==='shadow'&&state.market?.shadow===true||state.market?.night===night&&state.market.sold.includes(id)}));
}
function buyMarket(state,id,now=Date.now(),random=Math.random){
 const offer=marketOffers(state,now).find(o=>o.id===id);if(!offer||offer.sold)return {ok:false,reason:'Dieses Angebot ist gerade nicht verfügbar.'};
 if(state.gold<offer.price)return {ok:false,reason:'Du hast nicht genug Taler.'};
 if(offer.items&&Object.entries(offer.items).some(([k,n])=>(state.items[k]||0)+n>ITEM_MAX))return {ok:false,reason:'Nicht genug Platz in deiner Tasche.'};
 if(id==='eliteegg'&&state.eggs.length>=EGG_MAX)return {ok:false,reason:'Deine Eiertasche ist voll.'};
 let species=null;if(id==='eliteegg'){const pool=ELITE.filter(k=>{const s=SPECIES[k];return !s.from&&!s.boss&&!s.starter&&!s.legendary&&!s.meteorOnly&&!s.fusionOnly&&!s.fishOnly;});if(!pool.length)return {ok:false,reason:'Der Händler hat kein Ei vorrätig.'};species=pool[clamp(Math.floor(random()*pool.length),0,pool.length-1)];}
 const night=marketNight(now),old=state.market||{night:-1,sold:[],shadow:false};
 if(old.night!==night){old.night=night;old.sold=[];}state.market=old;
 state.gold-=offer.price;old.sold.push(id);
 if(id==='shadow')old.shadow=true;
 else if(id==='eliteegg')state.eggs.push({id:Math.floor(now%1e9)+Math.floor(random()*1000),species,steps:EGG_STEPS,shiny:random()<.15});
 else for(const [k,n] of Object.entries(offer.items))state.items[k]=(state.items[k]||0)+n;
 return {ok:true,reason:offer.name+' gehört dir!'};
}

function creature(species,level,id,shiny=false){
 const m={id,species,level,hp:maxHP(species,level),xp:0,nature:seedNature(id+level*7,species),friend:30,mastery:0};if(shiny)m.shiny=true;return m;
}
function fresh(){return {version:1,shadowCity:Shadow?.fresh()||null,market:{night:-1,sold:[],shadow:false},legends:Legends?.fresh()||null,frontiers:Frontiers?.fresh()||null,adventure:root.MWAdventure?.fresh()||null,ownedSkins:['neon'],heroSkin:'neon',nextId:1,stones:REFILL,team:[],reserve:[],activeId:null,wins:0,gold:30,items:{potion:2,hyperpotion:0,superpotion:0,revive:0,superstone:0,antidote:1,burnheal:0,poisonheal:0,iceheal:0,paraheal:0,sternbonbon:0,freundkeks:0,sternsplitter:0,...Object.fromEntries(COMBAT_STONE_IDS.map(id=>[id,0]))},badges:[],bounties:[],bountyDone:[],eggs:[],photoDone:[],shinies:[],caveBosses:[],beaten:[],keyItems:[],photos:[],achievements:[],trades:[],cloudCode:null,hero:null,healers:[],online:null,onlineJoined:false,fought:{},defeated:{},caughtBy:{},cards:{won:{},foil:{},normalCaught:{},holoCaught:{},deck:[],wins:0,losses:0,draws:0,pending:[]},messages:[],flags:[],waypoint:null,seen:[],caught:[],visited:[],opened:[],houseLoot:[],collectorStock:[],stats:{catches:0,evolutions:0,boss:0,trades:0,trainers:0,grunts:0,commander:0,morgrim:0,fished:0,bounties:0,eggs:0,photojobs:0,badgeMilestone:0,mquests:0,sidequests:0,harvests:0,steps:0,playtime:0,dailies:0,secrets:0,sold:0},quest:{index:0,accepted:false,base:0},mquest:null,sideQuests:[],sqTaken:[],msgDeleted:[],cosmetics:[],rumors:[],rumorDone:[],cleared:[],rival:{ch:0,next:0,wins:0,losses:0},home:{level:0,beds:[],deco:[],residents:[],visitDay:0},daily:{day:0,streak:0,best:0}};}
function normalize(raw){
 if(!raw||raw.version!==1)return fresh();
 const result=fresh(), seen=new Set();
 if(Shadow)result.shadowCity=Shadow.normalize(raw.shadowCity);
 if(raw.market&&typeof raw.market==='object'){const m=raw.market;result.market={night:Number.isSafeInteger(m.night)&&m.night>=0?m.night:-1,sold:Array.isArray(m.sold)?[...new Set(m.sold.filter(id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(MARKET_STOCK,id)))]:[],shadow:m.shadow===true};}
 if(Legends)result.legends=Legends.normalize(raw.legends,{SPECIES,MAX_LEVEL});
 if(root.MWAdventure)result.adventure=root.MWAdventure.normalize(raw.adventure);
 if(Frontiers){result.frontiers=Frontiers.normalize(raw.frontiers);const p=result.frontiers.portal;if(p&&!Frontiers.validPortal(p,{SPECIES}))result.frontiers.portal=null;}
 const read=list=>Array.isArray(list)?list.filter(m=>m&&isSpecies(m.species)&&Number.isSafeInteger(m.id)&&m.id>0&&!seen.has(m.id)&&seen.add(m.id)).map(m=>{
  const level=clamp(Number.isInteger(m.level)?m.level:1,1,MAX_LEVEL);
  const extra={nature:NATURES[m.nature]?m.nature:seedNature(m.id,m.species),friend:clamp(Number.isInteger(m.friend)?m.friend:30,0,FRIEND_MAX)};extra.mastery=masteryWins(m);if(level===MAX_LEVEL){const p=prestigeInfo(m);extra.prestige=p.rank;extra.prestigeWins=p.progress;}if(auraUnlocked(result,m,m.aura))extra.aura=m.aura;if(m.fav===true)extra.fav=true;{const nk=typeof m.nick==='string'?cleanName(m.nick):'';if(nk)extra.nick=nk;}if(m.shiny===true)extra.shiny=true;if(STATUS[m.status])extra.status=m.status;
  const slots=normalizeMoveSlots({...m,level,friend:extra.friend},m.moveSlots);if(slots)extra.moveSlots=slots;
  return {...extra,id:m.id,species:m.species,level,hp:clamp(Number.isFinite(m.hp)?Math.round(m.hp):maxHP(m.species,level),0,maxHP(m.species,level)),xp:clamp(Number.isFinite(m.xp)?Math.floor(m.xp):0,0,threshold(level)-1)};
 }):[];
 const team=read(raw.team);
 result.team=team.slice(0,MAX_TEAM);
 result.reserve=[...team.slice(MAX_TEAM),...read(raw.reserve)];
 result.activeId=result.team.some(m=>m.id===raw.activeId)?raw.activeId:result.team[0]?.id??null;
 result.nextId=Math.max(Number.isSafeInteger(raw.nextId)?raw.nextId:1,1,...[...seen].map(id=>id+1));
 result.stones=clamp(Number.isInteger(raw.stones)?raw.stones:REFILL,0,ITEM_MAX);
 result.wins=Math.max(0,Number.isInteger(raw.wins)?raw.wins:0);
 result.gold=clamp(Number.isInteger(raw.gold)?raw.gold:result.gold,0,999999);
 if(raw.items&&typeof raw.items==='object')for(const key of Object.keys(result.items))result.items[key]=clamp(Number.isInteger(raw.items[key])?raw.items[key]:result.items[key],0,ITEM_MAX);
 const owned=[...result.team,...result.reserve].map(m=>m.species);
 const list=(value,extra)=>[...new Set([...(Array.isArray(value)?value:[]),...extra])].filter(isSpecies);
 result.caught=list(raw.caught,owned);
 result.seen=list(raw.seen,result.caught);
 const keys=v=>Array.isArray(v)?[...new Set(v.filter(k=>typeof k==='string'&&k.length<40))].slice(0,5000):[];
 result.badges=Array.isArray(raw.badges)?raw.badges.filter(b=>b&&typeof b.key==='string'&&TYPES.includes(b.type)).slice(0,BADGE_MAX).map(b=>({key:b.key.slice(0,40),type:b.type,town:String(b.town||'').slice(0,40),leader:String(b.leader||'').slice(0,40),t:Number.isFinite(b.t)?b.t:0})):[];
 result.beaten=keys(raw.beaten).slice(-3000);result.keyItems=keys(raw.keyItems).filter(k=>k==='rod');
 result.shinies=keys(raw.shinies).filter(isSpecies);result.photos=keys(raw.photos).filter(isSpecies);result.achievements=keys(raw.achievements);
 if(Array.isArray(raw.bounties))result.bounties=raw.bounties.filter(b=>b&&typeof b.key==='string'&&isSpecies(b.species)&&Number.isInteger(b.x)&&Number.isInteger(b.y)&&ITEMS[b.item]&&b.item!=='stone').slice(0,BOUNTY_MAX).map(b=>({key:b.key.slice(0,60),species:b.species,level:clamp(b.level|0,1,100),x:b.x,y:b.y,title:String(b.title||'').slice(0,20),town:String(b.town||'').slice(0,40),reward:clamp(b.reward|0,0,5000),item:b.item}));
 result.eggs=Array.isArray(raw.eggs)?raw.eggs.filter(e=>e&&isSpecies(e.species)&&!SPECIES[e.species].mythical).slice(0,EGG_MAX).map(e=>({id:e.id|0,species:e.species,steps:clamp(e.steps|0,1,EGG_STEPS),shiny:e.shiny===true})):[];
 result.photoDone=Array.isArray(raw.photoDone)?raw.photoDone.filter(k=>typeof k==='string').map(k=>k.slice(0,40)).slice(-60):[];
 result.bountyDone=Array.isArray(raw.bountyDone)?raw.bountyDone.filter(k=>typeof k==='string').map(k=>k.slice(0,60)).slice(-300):[];
 result.cloudSavedAt=Number.isFinite(raw.cloudSavedAt)?raw.cloudSavedAt:0;
 result.cloudRev=Number.isInteger(raw.cloudRev)&&raw.cloudRev>=0?raw.cloudRev:0;
 if(typeof raw.cloudCode==='string'&&/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(raw.cloudCode))result.cloudCode=raw.cloudCode;
 if(Array.isArray(raw.trades))result.trades=raw.trades.filter(t=>t&&typeof t.code==='string'&&/^[A-Z2-9]{6,8}$/.test(t.code)&&t.mon&&isSpecies(t.mon.species)).slice(0,10).map(t=>({code:t.code,mon:{species:t.mon.species,level:clamp(Number.isInteger(t.mon.level)?t.mon.level:1,1,MAX_LEVEL),shiny:!!t.mon.shiny},t:Number.isFinite(t.t)?t.t:0}));result.caveBosses=keys(raw.caveBosses);
 // Up to six display records, not recruitable creatures or duplicate inventory IDs.
 result.collectorStock=Array.isArray(raw.collectorStock)?raw.collectorStock.filter(m=>m&&isSpecies(m.species)).slice(0,6).map(m=>({species:m.species,level:clamp(Number.isInteger(m.level)?m.level:1,1,MAX_LEVEL),shiny:m.shiny===true})):[];
 result.visited=keys(raw.visited);result.opened=keys(raw.opened);result.houseLoot=Array.isArray(raw.houseLoot)?[...new Set(raw.houseLoot.filter(k=>typeof k==='string'&&/^h:-?\d{1,8},-?\d{1,8}:[01]:(gold|item|chest|rare)$/.test(k)))]:[];result.flags=keys(raw.flags);
 result.ownedSkins=[...new Set(['neon',...(Array.isArray(raw.ownedSkins)?raw.ownedSkins.filter(isHeroSkin):[])])];
 if(result.ownedSkins.includes(raw.heroSkin))result.heroSkin=raw.heroSkin;
 if(raw.hero&&typeof raw.hero.name==='string'){const n=cleanName(raw.hero.name);if(n)result.hero={name:n,gender:raw.hero.gender==='w'?'w':'m'};}
 const counts=v=>{const o={};if(v&&typeof v==='object')for(const [k,n] of Object.entries(v))if(isSpecies(k)&&Number.isInteger(n)&&n>0)o[k]=Math.min(n,1e6);return o;};
 result.fought=counts(raw.fought);result.defeated=counts(raw.defeated);result.caughtBy=counts(raw.caughtBy);
 const cards=raw.cards||{},validCard=k=>typeof k==='string'&&isSpecies(k.startsWith('*')?k.slice(1):k);
 const cardList=v=>Array.isArray(v)?v.filter(validCard).slice(0,4):[];
 for(const k of ['won','foil','normalCaught','holoCaught'])result.cards[k]=counts(cards[k]);
 for(const k of ['wins','losses','draws'])result.cards[k]=Number.isSafeInteger(cards[k])&&cards[k]>0?cards[k]:0;
 // Older saves kept catch totals and the set of known shiny species.
 if(!cards.normalCaught){
  const shiny=new Set(result.shinies),live={},gloss={};
  for(const mon of [...result.team,...result.reserve]){
   count(live,mon.species);if(mon.shiny)count(gloss,mon.species);
  }
  for(const id of new Set([...result.caught,...shiny,...Object.keys(result.caughtBy)])){
   const h=Math.max(shiny.has(id)?1:0,gloss[id]||0);
   const n=Math.max((result.caughtBy[id]||1)-h,(live[id]||0)-(gloss[id]||0));
   if(h)result.cards.holoCaught[id]=h;
   if(n>0)result.cards.normalCaught[id]=n;
  }
 }
 result.cards.deck=cardList(cards.deck);result.cards.pending=cardList(cards.pending);
 if(Array.isArray(raw.messages))result.messages=raw.messages.filter(m=>m&&typeof m.id==='string'&&typeof m.text==='string').slice(-80).map(m=>({id:m.id.slice(0,40),from:String(m.from||'').slice(0,40),title:String(m.title||'').slice(0,80),text:m.text.slice(0,600),t:Number.isFinite(m.t)?m.t:0,read:!!m.read,...(typeof m.done==='string'?{done:m.done.slice(0,400)}:{})}));
 if(Array.isArray(raw.sqTaken))result.sqTaken=raw.sqTaken.filter(k=>typeof k==='string'&&k.length<40).slice(-200);
 if(Array.isArray(raw.sideQuests))result.sideQuests=raw.sideQuests.filter(q=>q&&typeof q.id==='string'&&MQ_KINDS[q.kind]&&TYPES.includes(q.type)&&Number.isInteger(q.goal)&&q.goal>0&&Number.isInteger(q.base)&&q.base>=0&&Number.isInteger(q.gold)&&q.gold>=0&&ITEMS[q.item]&&Number.isInteger(q.count)).slice(0,SQ_MAX).map(q=>({id:q.id.slice(0,40),kind:q.kind,type:q.type,goal:Math.min(q.goal,999),base:q.base,from:String(q.from||'').slice(0,40),gold:Math.min(q.gold,5000),item:q.item,count:Math.min(q.count,10),told:!!q.told}));
 result.cleared=Array.isArray(raw.cleared)?[...new Set(raw.cleared.filter(k=>typeof k==='string'&&/^s-?\d{1,7},-?\d{1,7}$/.test(k)))].slice(-3000):[];
 if(raw.daily&&typeof raw.daily==='object'){const d=raw.daily,n=v=>Number.isInteger(v)&&v>=0?v:0;result.daily={day:n(d.day),streak:Math.min(n(d.streak),100000),best:n(d.best)};}
 if(raw.home&&typeof raw.home==='object'){const h=raw.home,lv=Number.isInteger(h.level)?clamp(h.level,0,HOME_LEVELS.length-1):0,L=HOME_LEVELS[lv];
  result.home={level:lv,beds:L?Array.from({length:L.beds},(_,i)=>{const b=Array.isArray(h.beds)?h.beds[i]:null;return b&&SEEDS[b.seed]&&Number.isFinite(b.t)?{seed:b.seed,t:b.t}:{seed:'',t:0};}):[],
   deco:L&&Array.isArray(h.deco)?h.deco.filter(d=>d&&DECOS[d.id]&&Number.isInteger(d.x)&&Number.isInteger(d.y)&&d.x>0&&d.y>0&&d.x<L.w-1&&d.y<L.h-1).slice(0,L.deco).map(d=>({id:d.id,x:d.x,y:d.y})):[],
   residents:L&&Array.isArray(h.residents)?[...new Set(h.residents.filter(Number.isInteger))].slice(0,L.residents):[],visitDay:Number.isInteger(h.visitDay)?h.visitDay:0};}
 if(raw.rival&&typeof raw.rival==='object'){const r=raw.rival,n=v=>Number.isInteger(v)&&v>=0?v:0;result.rival={ch:Math.min(n(r.ch),999),next:Number.isFinite(r.next)?r.next:0,wins:n(r.wins),losses:n(r.losses)};}
 if(Array.isArray(raw.rumors))result.rumors=raw.rumors.filter(r=>r&&typeof r.key==='string'&&isSpecies(r.species)&&Number.isInteger(r.x)&&Number.isInteger(r.y)&&Number.isInteger(r.level)).slice(0,RUMOR_MAX).map(r=>({key:r.key.slice(0,40),species:r.species,level:clamp(r.level,1,MAX_LEVEL),x:r.x,y:r.y,town:String(r.town||'').slice(0,40),t:Number.isFinite(r.t)?r.t:Date.now()}));
 if(Array.isArray(raw.rumorDone))result.rumorDone=raw.rumorDone.filter(k=>typeof k==='string'&&k.length<=40).slice(-200);
 if(Array.isArray(raw.cosmetics))result.cosmetics=[...new Set(raw.cosmetics.filter(id=>COSMETICS.some(c=>c.id===id)))];
 if(Array.isArray(raw.msgDeleted))result.msgDeleted=raw.msgDeleted.filter(k=>typeof k==='string'&&k.length<=40).slice(-400);
 const mq=raw.mquest;if(mq&&typeof mq==='object'&&Number.isInteger(mq.n)&&mq.n>=0&&MQ_KINDS[mq.kind]&&TYPES.includes(mq.type)&&Number.isInteger(mq.goal)&&mq.goal>0&&Number.isInteger(mq.base)&&mq.base>=0&&typeof mq.id==='string')result.mquest={n:Math.min(mq.n,1e6),kind:mq.kind,type:mq.type,goal:Math.min(mq.goal,999),base:mq.base,from:String(mq.from||'').slice(0,40),id:mq.id.slice(0,40),told:!!mq.told};
 if(raw.online&&typeof raw.online.id==='string'&&/^[0-9a-f-]{36}$/i.test(raw.online.id)&&typeof raw.online.secret==='string'&&/^[0-9a-f]{48}$/.test(raw.online.secret))result.online={id:raw.online.id,secret:raw.online.secret};
 result.onlineJoined=!!raw.onlineJoined&&!!result.online;
 if(Array.isArray(raw.healers))result.healers=raw.healers.filter(h=>h&&typeof h.key==='string'&&Number.isInteger(h.x)&&Number.isInteger(h.y)).slice(0,500).map(h=>({key:h.key.slice(0,40),label:String(h.label||'Heilhaus').slice(0,40),x:h.x,y:h.y}));
 if(raw.waypoint&&Number.isInteger(raw.waypoint.x)&&Number.isInteger(raw.waypoint.y))result.waypoint={x:raw.waypoint.x,y:raw.waypoint.y,label:String(raw.waypoint.label||'Ziel').slice(0,40)};
 if(raw.stats&&typeof raw.stats==='object')for(const key of Object.keys(result.stats))result.stats[key]=Math.max(0,Number.isInteger(raw.stats[key])?raw.stats[key]:0);
 if(raw.quest&&typeof raw.quest==='object')result.quest={index:clamp(Number.isInteger(raw.quest.index)?raw.quest.index:0,0,QUESTS.length),accepted:!!raw.quest.accepted,base:Math.max(0,Number.isInteger(raw.quest.base)?raw.quest.base:0)};
 return result;
}
function cleanName(v){return String(v).replace(/[<>&"'`\u0000-\u001f]/g,'').trim().slice(0,14);}
/* Nachrichten-Aufträge: immer genau ein Auftrag per Nachricht. „Erledigt“ antworten → Belohnung → nächste Nachricht. */
const MQ_FROM=['Fischer Jost','Oma Rosi','Professorin Linde','Ranger Bo','Bäcker Hugo','Arenafan Tilda','Händlerin Mira','Forscherin Ida'];
const typeSum=(o,t)=>Object.entries(o||{}).reduce((a,[id,n])=>a+(SPECIES[id]&&SPECIES[id].type===t?n:0),0);
const MQ_KINDS={
 catch:{g:4,v:s=>s.stats.catches,title:'Fangauftrag',ask:(g)=>'Fang bitte '+g+' Weedmons – egal welche. Ich will sehen, ob du das Zeug zum Trainer hast!'},
 newspecies:{g:2,v:s=>s.caught.length,title:'Neue Arten',ask:(g)=>'Fang '+g+' Weedmon-Arten, die du noch nie gefangen hast. Für meine Forschung zählt jede neue Art!'},
 catchtype:{g:2,v:(s,t)=>typeSum(s.caughtBy,t),title:'Typ-Sammler',ask:(g,t)=>'Ich brauche '+g+' '+t+'-Weedmons in Trainerhand. Kannst du welche fangen?'},
 win:{g:6,v:s=>s.wins,title:'Kampftraining',ask:(g)=>'Gewinn '+g+' Kämpfe! Training ist alles.'},
 defeattype:{g:4,v:(s,t)=>typeSum(s.defeated,t),title:'Plagegeister',ask:(g,t)=>'Wilde '+t+'-Weedmons machen hier Ärger. Besiege bitte '+g+' von ihnen!'},
 trainer:{g:2,v:s=>s.stats.trainers,title:'Trainer-Duelle',ask:(g)=>'Besiege '+g+' Trainer auf den Straßen. Zeig ihnen, wer hier der Beste ist!'},
 evolve:{g:1,v:s=>s.stats.evolutions,title:'Entwicklung',ask:(g)=>'Lass '+(g>1?g+' Weedmons':'ein Weedmon')+' sich entwickeln. Ich will das unbedingt mal sehen!'},
 fish:{g:2,v:s=>s.stats.fished,title:'Angelauftrag',ask:(g)=>'Angel '+g+' Weedmons aus dem Wasser und fang sie. Petri Heil!'},
 photo:{g:2,v:s=>s.photos.length,title:'Fotoauftrag',ask:(g)=>'Mach Fotos von '+g+' Weedmon-Arten, die noch nicht in deinem Album sind.'},
 visit:{g:1,v:s=>s.visited.length,title:'Reiseauftrag',ask:(g)=>'Besuch '+(g>1?g+' Orte, an denen':'einen Ort, an dem')+' du noch nie warst. Die Welt ist groß!'}
};
const MQ_ORDER=['catch','win','catchtype','fish','defeattype','newspecies','trainer','visit','photo','evolve','catch','defeattype','win','catchtype'];
const MQ_ITEMS=[['stone',5],['potion',3],['superpotion',2],['superstone',3],['freundkeks',2],['revive',1],['sternbonbon',1]];
function mqReward(n){const [item,c]=MQ_ITEMS[n%MQ_ITEMS.length];return {gold:Math.min(3000,80+n*30),item,count:c,egg:n>0&&n%10===9};}
function mqEnsure(state){
 if(!state.team.length)return null;
 if(state.mquest&&state.messages.some(m=>m.id===state.mquest.id))return state.mquest;
 const n=state.mquest?state.mquest.n:0,kind=MQ_ORDER[n%MQ_ORDER.length],K=MQ_KINDS[kind],type=TYPES[(n*5+2)%TYPES.length];
 const tier=Math.min(4,Math.floor(n/MQ_ORDER.length)),goal=Math.max(1,Math.round(K.g*(1+tier*.5)));
 const from=MQ_FROM[n%MQ_FROM.length],id='mq'+n+'-'+(Date.now()%1e6),r=mqReward(n);
 state.mquest={n,kind,type,goal,base:K.v(state,type),from,id};
 const rw=r.gold+' Taler, '+r.count+'× '+ITEMS[r.item].name+(r.egg?' und ein seltenes Ei':'');
 message(state,id,from,'📋 Auftrag '+(n+1)+': '+K.title,K.ask(goal,type)+' Antworte mit „Erledigt“, sobald du fertig bist. Belohnung: '+rw+'.');
 return state.mquest;
}
function mqProgress(state){const q=state.mquest;if(!q)return null;const cur=Math.max(0,Math.min(q.goal,MQ_KINDS[q.kind].v(state,q.type)-q.base));return {cur,goal:q.goal,done:cur>=q.goal};}
function mqClaim(state){
 const q=state.mquest,p=mqProgress(state);if(!q||!p.done)return null;
 const r=mqReward(q.n);state.gold+=r.gold;if(r.item==='stone')state.stones=Math.min(ITEM_MAX,state.stones+r.count);else state.items[r.item]=Math.min(ITEM_MAX,(state.items[r.item]||0)+r.count);
 let egg=false;if(r.egg){if(state.eggs.length<EGG_MAX){const pool=eggPool();state.eggs.push({id:Date.now()%1e9,species:pool[Math.floor(Math.random()*pool.length)],steps:EGG_STEPS,shiny:Math.random()<0.15});egg=true;}else state.items.sternbonbon=Math.min(ITEM_MAX,(state.items.sternbonbon||0)+3);}
 const txt='Danke dir! Hier ist deine Belohnung: '+r.gold+' Taler und '+r.count+'× '+ITEMS[r.item].name+(r.egg?(egg?' – und ein seltenes Weedmon-Ei! 🥚':' – und 3 Sternbonbons, weil dein Eierkorb voll ist.'):'.')+' Ich melde mich bald wieder!';
 const m=state.messages.find(x=>x.id===q.id);if(m){m.done=txt;m.read=true;}
 state.stats.mquests=(state.stats.mquests||0)+1;
 state.mquest={...q,n:q.n+1,id:''};mqEnsure(state);
 return {...r,egg,text:txt};
}
/* Neben-Aufträge von Leuten in Dörfern, Städten und auf Reisen (max. 3 gleichzeitig, verfolgt per Handy) */
const SQ_MAX=3;
function sqOffer(state,seed,from){
 if(!state.team.length||state.wins<1||(state.sideQuests||[]).length>=SQ_MAX)return null;
 const day=Math.floor(Date.now()/86400000),h=Math.abs((seed*2654435761+day*40503)|0);
 const key='sq'+(seed>>>0)%1e8+'-'+day;if(h%100>=30||state.sqTaken.includes(key))return null;
 const kinds=Object.keys(MQ_KINDS),kind=kinds[h%kinds.length],K=MQ_KINDS[kind],type=TYPES[(h>>4)%TYPES.length];
 const lvl=Math.max(...state.team.map(m=>m.level)),goal=Math.max(1,Math.round(K.g*(.7+((h>>8)%5)*.15)));
 const [item,count]=MQ_ITEMS[(h>>12)%MQ_ITEMS.length];
 return {key,kind,type,goal,from:String(from||'Reisender').slice(0,40),gold:Math.min(5000,120+lvl*12+goal*20),item,count,title:K.title,ask:K.ask(goal,type)};
}
function sqAccept(state,o){
 if(!o||state.sideQuests.length>=SQ_MAX||state.sqTaken.includes(o.key))return false;
 const id='sq'+(Date.now()%1e9);
 state.sideQuests.push({id,kind:o.kind,type:o.type,goal:o.goal,base:MQ_KINDS[o.kind].v(state,o.type),from:o.from,gold:o.gold,item:o.item,count:o.count});
 state.sqTaken.push(o.key);if(state.sqTaken.length>200)state.sqTaken.shift();
 message(state,id,o.from,'📌 Bitte: '+o.title,o.ask+' Schreib mir „Erledigt“, wenn du es geschafft hast. Belohnung: '+o.gold+' Taler, '+o.count+'× '+ITEMS[o.item].name+'.');
 return true;
}
function questFor(state,id){if(id===storyId(state)){const i=questInfo(state);return !i.finished&&i.accepted?{id,story:true}:null;}if(state.mquest&&state.mquest.id===id)return state.mquest;return (state.sideQuests||[]).find(q=>q.id===id)||null;}
function questProgress(state,id){const q=questFor(state,id);if(!q)return null;if(q.story){const i=questInfo(state);return {cur:i.progress,goal:i.quest.need,done:i.complete};}const cur=Math.max(0,Math.min(q.goal,MQ_KINDS[q.kind].v(state,q.type)-q.base));return {cur,goal:q.goal,done:cur>=q.goal};}
function questClaim(state,id){
 if(id===storyId(state))return storyClaim(state,id);
 if(state.mquest&&state.mquest.id===id)return mqClaim(state);
 const q=(state.sideQuests||[]).find(x=>x.id===id),p=questProgress(state,id);if(!q||!p.done)return null;
 state.gold+=q.gold;if(q.item==='stone')state.stones=Math.min(ITEM_MAX,state.stones+q.count);else state.items[q.item]=Math.min(ITEM_MAX,(state.items[q.item]||0)+q.count);
 const txt='Wow, vielen Dank! Wie versprochen: '+q.gold+' Taler und '+q.count+'× '+ITEMS[q.item].name+'. Du bist echt ein Schatz!';
 const m=state.messages.find(x=>x.id===id);if(m){m.done=txt;m.read=true;}
 state.sideQuests=state.sideQuests.filter(x=>x!==q);state.stats.sidequests=(state.stats.sidequests||0)+1;
 return {gold:q.gold,item:q.item,count:q.count,text:txt};
}
function readyQuests(state){return [questFor(state,storyId(state)),state.mquest,...(state.sideQuests||[])].filter(q=>q&&q.id&&state.messages.some(m=>m.id===q.id)&&questProgress(state,q.id)?.done);}
/* Handy-Designs & Hintergründe zum Kaufen beim Händler */
const COSMETICS=[
 {id:'gold',kind:'theme',name:'Goldrausch',price:6000},
 {id:'aurora',kind:'theme',name:'Polarlicht',price:4500},
 {id:'cyber',kind:'theme',name:'Cyber',price:4500},
 {id:'smaragd',kind:'theme',name:'Smaragd',price:3500},
 {id:'marmor',kind:'theme',name:'Marmor',price:3000},
 {id:'w-aurora',kind:'wall',name:'Nordlichter',price:3000},
 {id:'w-galaxy',kind:'wall',name:'Galaxie',price:3500},
 {id:'w-goldrain',kind:'wall',name:'Goldregen',price:4000},
 {id:'w-sakuramoon',kind:'wall',name:'Kirschblütenmond',price:2500},
 {id:'w-crystal',kind:'wall',name:'Kristallhöhle',price:2000}
];
function ownsCosmetic(state,id){return !COSMETICS.some(c=>c.id===id)||(state.cosmetics||[]).includes(id);}
function buyCosmetic(state,id){const c=COSMETICS.find(x=>x.id===id);if(!c||state.cosmetics.includes(id)||state.gold<c.price)return false;state.gold-=c.price;state.cosmetics.push(id);return true;}
function canDeleteMessage(state,id){return !questFor(state,id);}
function deleteMessages(state,ids){
 const del=new Set(ids.filter(id=>canDeleteMessage(state,id)));if(!del.size)return 0;
 state.messages=state.messages.filter(m=>!del.has(m.id));state.msgDeleted=[...state.msgDeleted.filter(id=>!del.has(id)),...del].slice(-400);return del.size;
}
function message(state,id,from,title,text){
 if(state.messages.some(m=>m.id===id)||(state.msgDeleted||[]).includes(id))return false;
 state.messages.push({id,from,title,text,t:Date.now(),read:false});if(state.messages.length>80)state.messages.shift();return true;
}
function learnHealer(state,key,label,x,y){if(state.healers.some(h=>h.key===key))return false;state.healers.push({key,label,x,y});return true;}
function flag(state,id){if(state.flags.includes(id))return false;state.flags.push(id);return true;}
function count(map,id){map[id]=(map[id]||0)+1;}
const sum=map=>Object.values(map).reduce((a,b)=>a+b,0);
function load(storage){
 try{return normalize(JSON.parse(storage.getItem(KEY)));}catch{return fresh();}
}
function save(state,storage){try{storage.setItem(KEY,JSON.stringify(state));}catch{}}
function see(state,species){if(!state.seen.includes(species))state.seen.push(species);}
function own(state,species){see(state,species);if(!state.caught.includes(species))state.caught.push(species);}
function recruit(state,species,level,random=Math.random){
 const mon=creature(species,level,state.nextId++);mon.nature=NATURE_IDS[Math.floor(random()*NATURE_IDS.length)];mon.friend=40;
 (state.team.length<MAX_TEAM?state.team:state.reserve).push(mon);
 if(state.activeId===null)state.activeId=mon.id;
 own(state,species);
 return mon;
}
/* ---------- Weedmon-Box (bei Heilern) ---------- */
function findMon(state,id){let i=state.team.findIndex(m=>m.id===id);if(i>=0)return {where:'team',i,mon:state.team[i]};i=state.reserve.findIndex(m=>m.id===id);return i>=0?{where:'reserve',i,mon:state.reserve[i]}:null;}
/* Anführer ist immer Platz 1 im Team (falls K.o., kämpft das nächste fitte zuerst) */
function fixActive(state){const a=state.team.find(m=>m.hp>0)||state.team[0];state.activeId=a?a.id:null;}
function makeLeader(state,id){const f=findMon(state,id);if(!f||f.where!=='team')return false;state.team.splice(f.i,1);state.team.unshift(f.mon);fixActive(state);return true;}
function setNick(state,id,nick){const f=findMon(state,id);if(!f)return false;const nk=cleanName(nick||'');if(nk&&nk!==SPECIES[f.mon.species].name)f.mon.nick=nk;else delete f.mon.nick;return true;}
function monName(mon){return mon?(mon.nick||SPECIES[mon.species]?.name||''):'';}
function toggleFav(state,id){const f=findMon(state,id);if(!f)return false;if(f.mon.fav)delete f.mon.fav;else f.mon.fav=true;return true;}
function boxSwap(state,a,b){
 const x=findMon(state,a),y=findMon(state,b);if(!x||!y||x.where===y.where)return false;
 const t=x.where==='team'?x:y,r=x.where==='team'?y:x;
 state.team[t.i]=r.mon;state.reserve.splice(r.i,1);state.reserve.unshift(t.mon);
 if(state.activeId===t.mon.id)state.activeId=r.mon.id;fixActive(state);return true;
}
function boxDeposit(state,id){const f=findMon(state,id);if(!f||f.where!=='team'||state.team.length<=1)return false;state.team.splice(f.i,1);state.reserve.unshift(f.mon);fixActive(state);return true;}
function boxWithdraw(state,id){const f=findMon(state,id);if(!f||f.where!=='reserve'||state.team.length>=MAX_TEAM)return false;state.reserve.splice(f.i,1);state.team.push(f.mon);fixActive(state);return true;}
function boxMove(state,id,dir){const f=findMon(state,id);if(!f||f.where!=='team')return false;const j=f.i+dir;if(j<0||j>=state.team.length)return false;[state.team[f.i],state.team[j]]=[state.team[j],state.team[f.i]];fixActive(state);return true;}
/* Ankauf: Sammler Bodo kauft Weedmons aus der Box – Preis steigt mit Seltenheit, Entwicklungsstufe und Level */
function evoStage(id){let n=0,s=SPECIES[id];while(s&&s.from&&n<6){n++;s=SPECIES[s.from];}return n;}
function sellPrice(mon){
 const s=SPECIES[mon.species];if(!s)return 0;
 let base=s.mythical?4500:s.legendary?1500:s.elite?250:30*(1+evoStage(mon.species)*.6);
 if(s.meteorOnly)base*=1.5;if(mon.shiny)base*=8;
 return Math.round(base*(1+mon.level/10));
}
function sellMon(state,id){
 const i=state.reserve.findIndex(m=>m.id===id);if(i<0)return 0;const mon=state.reserve[i];if(mon.fav)return 0;
 const price=sellPrice(mon);if(price<=0)return 0;state.reserve.splice(i,1);state.gold+=price;
 state.collectorStock=[{species:mon.species,level:mon.level,shiny:mon.shiny===true},...(state.collectorStock||[])].slice(0,6);
 state.home.residents=state.home.residents.filter(x=>x!==id);state.stats.sold++;return price;
}
function boxRelease(state,id){const f=findMon(state,id);if(!f||(f.where==='team'&&state.team.length<=1))return false;(f.where==='team'?state.team:state.reserve).splice(f.i,1);fixActive(state);return true;}
function active(state){return state.team.find(m=>m.id===state.activeId&&m.hp>0)||state.team.find(m=>m.hp>0);}
function heal(state){for(const mon of [...state.team,...state.reserve]){mon.hp=maxHP(mon.species,mon.level);delete mon.status;}}
function gift(state){
 const total=state.stones+state.items.superstone;
 if(total>0||state.gold>=ITEMS.stone.price)return 0;
 state.stones+=GIFT;return GIFT;
}
const TYPES=['Natur','Feuer','Wasser','Insekt','Stein','Luft','Elektro','Eis'];
const STATUS={
 burn:{name:'Verbrannt',short:'BRN',color:'#f5a078'},
 poison:{name:'Vergiftet',short:'GIF',color:'#c99be8'},
 freeze:{name:'Eingefroren',short:'EIS',color:'#bfe8f7'},
 paralyze:{name:'Gelähmt',short:'PAR',color:'#ffe066'}
};
const TYPE_MOVES={
 Feuer:[{name:'Glimmfunke',power:9,status:'burn',chance:.35,level:6},{name:'Feuersturm',power:21,level:16}],
 Wasser:[{name:'Schwallwelle',power:12,level:6},{name:'Tsunami',power:21,level:16}],
 Natur:[{name:'Giftranke',power:9,status:'poison',chance:.4,level:6},{name:'Blütensturm',power:21,level:16}],
 Insekt:[{name:'Giftstachel',power:9,status:'poison',chance:.45,level:6},{name:'Schwarmangriff',power:20,level:16}],
 Stein:[{name:'Kieselhagel',power:12,level:6},{name:'Bergsturz',power:21,level:16}],
 Luft:[{name:'Böenschnitt',power:12,level:6},{name:'Orkan',power:21,level:16}],
 Elektro:[{name:'Funkenschlag',power:9,status:'paralyze',chance:.35,level:6},{name:'Donnerkeil',power:21,level:16}],
 Eis:[{name:'Frosthauch',power:9,status:'freeze',chance:.25,level:6},{name:'Blizzard',power:21,level:16}]
};
const LATE_MOVE={name:'Hyperstoß',type:'Neutral',power:24,level:28};
/* Attacken-Wirkungen: zusätzliche Effekte neben Schaden und Statuseffekt */
const MOVE_EFFECTS={
 drain:{name:'Lebensraub',icon:'🩸',desc:'heilt 40 % des Schadens'},
 multi:{name:'Serie',icon:'✖',desc:'trifft 2–4 Mal'},
 recoil:{name:'Wucht',icon:'💥',desc:'sehr stark, 25 % Rückstoß'},
 boost:{name:'Aufladen',icon:'⬆',desc:'eigener Angriff +1 Stufe'},
 weaken:{name:'Bruch',icon:'⬇',desc:'Verteidigung des Gegners −1 Stufe'},
 shield:{name:'Schutz',icon:'🛡',desc:'halbiert den nächsten Treffer'},
 heal:{name:'Erholung',icon:'✚',desc:'heilt 30 % der KP'},
 pierce:{name:'Durchschlag',icon:'➶',desc:'ignoriert die Verteidigung'}
};
/* Neue Typ-Attacken mit Wirkung (im Attacken-Menü wählbar, ändern keine bestehende Auswahl) */
const EFFECT_MOVES={
 Feuer:[['Glutsauger',16,24,'drain'],['Flammenkaskade',22,36,'multi'],['Infernoschlag',32,50,'recoil']],
 Wasser:[['Quellheilung',10,24,'heal'],['Sprudelsalve',22,36,'multi'],['Tiefseedruck',26,50,'pierce']],
 Natur:[['Wurzelsog',16,24,'drain'],['Dornenpanzer',10,36,'shield'],['Urwaldwut',32,50,'recoil']],
 Insekt:[['Panzerknacker',14,24,'weaken'],['Stachelsalve',22,36,'multi'],['Chitinbohrer',26,50,'pierce']],
 Stein:[['Steinwall',10,24,'shield'],['Felsbrecher',18,36,'weaken'],['Meteorhammer',32,50,'recoil']],
 Luft:[['Rückenwind',10,24,'boost'],['Federhagel',22,36,'multi'],['Vakuumklinge',26,50,'pierce']],
 Elektro:[['Ladestrom',10,24,'boost'],['Kettenblitz',22,36,'multi'],['Gigavolt',32,50,'recoil']],
 Eis:[['Eisspiegel',10,24,'shield'],['Frostbiss',16,36,'drain'],['Gletscherbruch',26,50,'pierce']]
};
/* Kombi-Attacken: zwei Typen, es zählt der wirksamere. Jede Art hat eine feste Zweit-Neigung. */
const COMBO_TYPES=['Natur','Feuer','Wasser','Insekt','Stein','Luft','Elektro','Eis'];
const COMBO_NAMES={'Natur+Feuer':'Aschenblüte','Natur+Wasser':'Lotusflut','Natur+Insekt':'Schwarmranke','Natur+Stein':'Moosgeröll','Natur+Luft':'Blütenwirbel','Natur+Elektro':'Rankenblitz','Natur+Eis':'Reifdorn',
 'Feuer+Wasser':'Dampfexplosion','Feuer+Insekt':'Glutschwarm','Feuer+Stein':'Magmaschlag','Feuer+Luft':'Feuerwirbel','Feuer+Elektro':'Plasmaschuss','Feuer+Eis':'Frostfeuer',
 'Wasser+Insekt':'Wasserläuferstoß','Wasser+Stein':'Schlammlawine','Wasser+Luft':'Monsun','Wasser+Elektro':'Strudelblitz','Wasser+Eis':'Hagelflut',
 'Insekt+Stein':'Panzerkäferstoß','Insekt+Luft':'Mottensturm','Insekt+Elektro':'Summvolt','Insekt+Eis':'Frostschwarm',
 'Stein+Luft':'Sandsturm','Stein+Elektro':'Magnetfels','Stein+Eis':'Gletschergeröll','Luft+Elektro':'Gewitterfront','Luft+Eis':'Schneesturm','Elektro+Eis':'Kristallblitz'};
function strHash(t){let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}
function comboPartner(id){const t=SPECIES[id]?.type,others=COMBO_TYPES.filter(x=>x!==t);return t&&COMBO_TYPES.includes(t)?others[Math.floor(strHash('combo:'+id)*others.length)]:null;}
function comboMove(id){
 const t=SPECIES[id]?.type,p=comboPartner(id);if(!p)return null;
 const [a,b]=COMBO_TYPES.indexOf(t)<COMBO_TYPES.indexOf(p)?[t,p]:[p,t];
 return {key:'combo:'+a+'+'+b,name:COMBO_NAMES[a+'+'+b],type:t,type2:p,power:28,level:40};
}
/* Manche Art-Attacken bekommen eine feste Zusatzwirkung (ohne Stärke-Änderung) */
function speciesEffect(name){const r=strHash('fx:'+name);return r<.35?['drain','multi','pierce','weaken','boost'][Math.floor(r/.07)]:undefined;}
function extraMoves(id){
 const s=SPECIES[id];if(!s)return [];const out=(EFFECT_MOVES[s.type]||[]).map(([name,power,level,effect],i)=>({key:'fx:'+s.type+':'+i,name,type:s.type,power,level,effect}));
 const c=comboMove(id);if(c)out.push(c);return out;
}
function learnset(id){
 const s=SPECIES[id],list=[{key:"basic:ansturm",name:'Ansturm',type:'Neutral',power:9,level:1}];
 if(s.from){const p=SPECIES[s.from];list.push({key:"species:"+s.from,name:p.move,type:p.type,power:p.power,level:1,effect:speciesEffect(p.move)});}
 list.push({key:"species:"+id,name:s.move,type:s.type,power:s.power,level:1,effect:speciesEffect(s.move)});
 for(const [i,m] of (TYPE_MOVES[s.type]||[]).entries())list.push({...m,key:"type:"+s.type+":"+i,type:s.type});
 list.push({...LATE_MOVE,key:"basic:hyper"});
 if(s.fusionOnly)list.push({key:'fusion:goldlaub',name:'Goldlaub-Klinge',type:'Natur',power:20,level:15});
 return list;
}
function specialMove(mon){const t=SPECIES[mon.species].type;return {key:"friend:"+t,name:SPECIAL_MOVES[t],type:t,power:26,level:0,special:true};}
function defaultMoves(mon){const all=learnset(mon.species).filter(m=>m.level<=mon.level),list=all.slice(-4),sp=SPECIES[mon.species];if((mon.friend|0)>=200&&mon.id>0){if(sp.legendLine||sp.mythical){const signature=all.find(m=>m.name===sp.move);return [signature,...list.filter(m=>m.name!==sp.move).slice(-2),specialMove(mon)];}return [...list.slice(-3),specialMove(mon)];}return list;}
/* Manually selected attacks are stable across levels and evolutions.
   Save only canonical keys; never accept arbitrary powers or move data. */
function naturalMoveCatalog(mon){
 const found=new Map(),seen=new Set();let id=mon.species;
 while(id&&SPECIES[id]&&!seen.has(id)){seen.add(id);for(const move of [...learnset(id),...extraMoves(id)])if(move.level<=mon.level&&!found.has(move.key))found.set(move.key,move);id=SPECIES[id].from;}
 if((mon.friend|0)>=200&&mon.id>0){for(const species of seen){const move=specialMove({...mon,species});found.set(move.key,move);}}
 return [...found.values()];
}
function moveCatalog(mon){return new Map([...naturalMoveCatalog(mon),...COMBAT_STONE_IDS.map(id=>COMBAT_STONES[id].move)].map(m=>[m.key,m]));}
function normalizeMoveSlots(mon,raw){
 if(!Array.isArray(raw))return null;
 const catalog=moveCatalog(mon),keys=[],names=new Set();
 for(const key of raw.slice(0,4)){const m=typeof key==='string'?catalog.get(key):null;if(m&&!names.has(m.name)){keys.push(key);names.add(m.name);}}
 return keys.length?keys:null;
}
function moves(mon){
 const slots=normalizeMoveSlots(mon,mon.moveSlots);if(!slots)return defaultMoves(mon);
 const catalog=moveCatalog(mon);return slots.map(k=>catalog.get(k));
}
function hasCustomMoves(mon){return Array.isArray(mon?.moveSlots)&&mon.moveSlots.length>0;}
function fillMoveSlots(mon,candidates){if(!hasCustomMoves(mon))return;const current=moves(mon).slice();for(const candidate of candidates)if(current.length<4&&!current.some(m=>m.name===candidate.name))current.push(candidate);mon.moveSlots=current.map(m=>m.key);}
function availableNaturalMoves(mon){const current=moves(mon);return naturalMoveCatalog(mon).filter(m=>!current.some(c=>c.name===m.name));}
function stoneMove(id){return Object.hasOwn(COMBAT_STONES,id)?COMBAT_STONES[id].move:null;}
function teachAttack(state,id,moveKey,replaceKey=null,item=null){
 const f=findMon(state,id);if(!f)return {ok:false,reason:'Dieses Weedmon ist nicht mehr in deinem Besitz.'};
 const mon=f.mon,current=moves(mon),candidate=item?stoneMove(item):availableNaturalMoves(mon).find(m=>m.key===moveKey);
 if(!candidate||candidate.key!==moveKey)return {ok:false,reason:'Diese Attacke ist nicht verfügbar.'};
 if(item&&!(state.items[item]>0))return {ok:false,reason:'Du besitzt keine solche Frucht.'};
 if(current.some(m=>m.name===candidate.name))return {ok:false,reason:'Das Weedmon kennt diese Attacke bereits.'};
 let forgotten=null;const next=current.slice();
 if(current.length>=4){
  const at=current.findIndex(m=>m.key===replaceKey);if(at<0)return {ok:false,needsChoice:true,reason:'Wähle die Attacke, die vergessen werden soll.'};
  forgotten=next[at].name;next[at]=candidate;
 }else{if(replaceKey!==null)return {ok:false,reason:'Diese Auswahl ist nicht mehr aktuell.'};next.push(candidate);}
 mon.moveSlots=next.map(m=>m.key);if(item)state.items[item]--;
 return {ok:true,learned:candidate.name,forgotten};
}
function teachStone(state,id,item,replaceKey=null){const m=stoneMove(item);return m?teachAttack(state,id,m.key,replaceKey,item):{ok:false,reason:'Das ist keine Attackenfrucht.'};}
function learnNatural(state,id,key,replaceKey=null){return teachAttack(state,id,key,replaceKey);}
function newMoves(mon,fromLevel){return learnset(mon.species).filter(m=>m.level>fromLevel&&m.level<=mon.level).map(m=>m.name);}
/* Status: returns text for the start of a turn; may block the action */
function statusBeforeTurn(mon,random=Math.random){
 const calm=natureOf(mon)==='gelassen';
 if(mon.status&&(mon.friend|0)>=150&&mon.id>0&&random()<0.2){const st=STATUS[mon.status].name;delete mon.status;return {text:'schüttelt „'+st+'“ dir zuliebe ab!'};}
 if(mon.status==='freeze'){if(random()<(calm?0.6:0.35)){delete mon.status;return {text:'taut wieder auf!'};}return {text:'ist eingefroren und kann nichts tun.',skip:true};}
 if(mon.status==='paralyze'&&random()<(calm?0.15:0.3))return {text:'ist gelähmt und kann sich nicht bewegen!',skip:true};
 return null;
}
function statusAfterTurn(mon){
 if(mon.hp<=0||(mon.status!=='burn'&&mon.status!=='poison'))return null;
 const dmg=Math.max(1,Math.round(maxHP(mon.species,mon.level)*(mon.status==='burn'?0.07:0.09)*(natureOf(mon)==='gelassen'?0.5:1)));
 mon.hp=Math.max(0,mon.hp-dmg);
 return {damage:dmg,text:mon.status==='burn'?'leidet unter der Verbrennung':'leidet unter dem Gift'};
}
const STRONG={Feuer:['Natur','Insekt','Eis'],Wasser:['Feuer','Stein'],Natur:['Wasser','Stein'],Stein:['Luft','Feuer','Eis'],Luft:['Insekt','Natur'],Insekt:['Natur'],Elektro:['Wasser','Luft'],Eis:['Natur','Luft']};
const WEAK={Feuer:['Wasser','Stein'],Wasser:['Natur'],Natur:['Feuer','Luft','Insekt'],Stein:['Wasser','Natur'],Luft:['Stein','Elektro'],Insekt:['Feuer','Luft'],Elektro:['Natur','Stein'],Eis:['Feuer','Wasser','Eis']};
function effectiveness(type,target){return STRONG[type]?.includes(target)?1.5:WEAK[type]?.includes(target)?0.65:1;}
function strike(attacker,defender,move,random=Math.random,weather=''){
 const a=SPECIES[attacker.species],d=SPECIES[defender.species],factor=move.type2?Math.max(effectiveness(move.type,d.type),effectiveness(move.type2,d.type)):effectiveness(move.type,d.type);
 const wb=t=>(weather==='Regen'&&t==='Wasser')||(weather==='Gewitter'&&t==='Elektro')||(weather==='Schnee'&&t==='Eis'),boost=wb(move.type)||(move.type2&&wb(move.type2))?1.2:1;
 const fx=move.effect,atkM=1+0.2*(attacker._atk|0),defM=fx==='pierce'?0:1+0.2*(defender._def|0),hits=fx==='multi'?2+Math.floor(random()*3):1,pw=fx==='multi'?move.power*0.42:move.power;
 const burn=(attacker.status==='burn'?0.8:1)*(natureOf(attacker)==='mutig'?1.1:1)*(natureOf(defender)==='vorsichtig'?0.9:1);
 let damage=0;for(let h=0;h<hits;h++)damage+=Math.max(fx==='multi'?1:2,Math.round((pw*0.65+a.attack*0.55*(fx==='multi'?0.45:1)+(attacker.level-defender.level)*1.5*(fx==='multi'?0.45:1)-d.defense*0.45*defM*(fx==='multi'?0.45:1))*atkM*factor*boost*burn*(1+(attacker.level===MAX_LEVEL?prestigeInfo(attacker).bonus:0)/100)*(0.9+random()*0.2)));
 if(defender._shield){damage=Math.max(1,Math.round(damage/2));defender._shield=0;}
 defender.hp=Math.max(0,defender.hp-damage);
 // Wirkungen nach dem Treffer
 const eff={};const mx=maxHP(attacker.species,attacker.level);
 if(fx==='drain'&&attacker.hp>0){const h=Math.min(mx-attacker.hp,Math.round(damage*0.4));attacker.hp+=h;eff.heal=h;}
 if(fx==='heal'&&attacker.hp>0){const h=Math.min(mx-attacker.hp,Math.round(mx*0.3));attacker.hp+=h;eff.heal=h;}
 if(fx==='recoil'){const r=Math.max(1,Math.round(damage*0.25));attacker.hp=Math.max(attacker.hp>1?1:0,attacker.hp-r);eff.recoil=r;}
 if(fx==='boost'&&(attacker._atk|0)<3){attacker._atk=(attacker._atk|0)+1;eff.boost=attacker._atk;}
 if(fx==='weaken'&&defender.hp>0&&(defender._def|0)>-3){defender._def=(defender._def|0)-1;eff.weaken=defender._def;}
 if(fx==='shield'){attacker._shield=1;eff.shield=true;}
 if(hits>1)eff.hits=hits;
 let status=null;
 if(move.status&&defender.hp>0&&!defender.status&&!(move.status==='freeze'&&d.type==='Eis')&&!(move.status==='burn'&&d.type==='Feuer')&&random()<move.chance+(natureOf(attacker)==='frech'?0.12:0)){defender.status=move.status;status=move.status;}
  return {damage,factor,boost,status,eff};
}
function captureChance(mon,bonus=0,boss=false){
 if(boss||SPECIES[mon.species].boss)return 0;
 if(mon.status)bonus+=0.1;
 const remaining=clamp(mon.hp/maxHP(mon.species,mon.level),0,1);
 // Wenig KP zählen viel, das Level nur noch mäßig (max. −25 %): auch hohe Level lassen sich mit schwachen KP gut fangen
 const base=clamp(0.25+bonus+(1-remaining)*0.65-Math.min(0.25,Math.max(0,mon.level-2)*0.006),0.12,0.95);
 return SPECIES[mon.species].mythical?clamp(.008+bonus*.18+(1-remaining)*.12,.008,.18):SPECIES[mon.species].legendary?clamp(.015+bonus*.23+(1-remaining)*.17-Math.max(0,mon.level-42)*.0015,.015,.28):SPECIES[mon.species].elite?Math.max(.04,base*.65):base;
}
function gainXP(mon,amount){
 const old=mon.level;
 if(natureOf(mon)==='lernbegierig')amount=Math.round(amount*1.15);
 mon.xp+=amount;
 while(mon.level<MAX_LEVEL&&mon.xp>=threshold(mon.level)){
  mon.xp-=threshold(mon.level);const previous=maxHP(mon.species,mon.level);
  mon.level++;
 }
 if(mon.level>old){mon.hp=maxHP(mon.species,mon.level);fillMoveSlots(mon,learnset(mon.species).filter(m=>m.level>old&&m.level<=mon.level));} // Level-Up heilt vollständig
 if(mon.level>=MAX_LEVEL)mon.xp=Math.min(mon.xp,threshold(MAX_LEVEL)-1);
 return mon.level-old;
}
function canUse(item,mon){const it=ITEMS[item];if(!it||!mon)return false;if(it.kind==="combatStone")return !moves(mon).some(m=>m.name===it.move.name);const max=maxHP(mon.species,mon.level);if(it.kind==='heal')return mon.hp>0&&mon.hp<max;if(it.kind==='revive')return mon.hp===0;if(it.kind==='level')return mon.hp>0&&mon.level<MAX_LEVEL;if(it.kind==='friend')return (mon.friend|0)<FRIEND_MAX;if(it.kind==='status')return mon.hp>0&&!!mon.status&&(it.cures==='all'||it.cures===mon.status);return false;}
const USABLE=Object.keys(ITEMS).filter(k=>ITEMS[k].kind);
const HEALER_STOCK=['potion','hyperpotion','superpotion','revive','antidote','burnheal','poisonheal','iceheal','paraheal'];
function canEvolve(mon){const e=SPECIES[mon.species].evolve;return !!e&&mon.level>=e.level;}
function evolve(state,mon){
 if(!canEvolve(mon))return null;
 const from=mon.species,into=SPECIES[from].evolve.into,ratio=mon.hp/maxHP(from,mon.level);
 mon.species=into;mon.hp=Math.max(1,Math.round(ratio*maxHP(into,mon.level)));fillMoveSlots(mon,learnset(into).filter(m=>m.level<=mon.level));
 own(state,into);if(mon.shiny&&!state.shinies.includes(into))state.shinies.push(into);state.stats.evolutions++;
 return {from,into};
}
function reward(level){return 6+level*3;}
/* Erfolge: jede Stufe ein eigenes Abzeichen */
const CATCHABLE=ORDER.filter(id=>!SPECIES[id].boss).length;
const ACH=[
 ['catch','🎯','Fänger','Weedmons gefangen',s=>s.stats.catches,[1,10,50,100,250]],
 ['fight','⚔️','Kämpfer','Kämpfe bestritten',s=>Object.values(s.fought).reduce((a,b)=>a+b,0),[10,100,500,1000]],
 ['species','📖','Sammler','verschiedene Arten gefangen',s=>s.caught.length,[10,20,49,100,149,250,400,500,649,1000,1500,2000,2475,2750,CATCHABLE]],
 ['shiny','✦','Glitzerjäger','Holo-Arten gefangen',s=>s.shinies.length,[1,5]],
 ['badge','🏅','Ordenträger','verschiedene Typ-Orden',s=>new Set(s.badges.map(b=>b.type)).size,[1,4,8]],
 ['arenas','🏟️','Arena-Sammler','Arena-Orden insgesamt',s=>new Set(s.badges.map(b=>b.key)).size,[12,25,50,100,250,500,1000]],
 ['photo','📷','Profi-Fotograf','Fotoaufträge erledigt',s=>s.stats.photojobs||0,[1,10,30]],
 ['egg','🥚','Eierexperte','Eier ausgebrütet',s=>s.stats.eggs||0,[1,5,15]],
 ['bounty','📋','Kopfgeldjäger','Kopfgelder kassiert',s=>s.stats.bounties||0,[1,10,50]],
 ['friend','💖','Beste Freunde','Weedmons mit bester Freundschaft',s=>[...s.team,...s.reserve].filter(m=>(m.friend|0)>=200).length,[1,6]],
 ['chest','🕳️','Höhlenforscher','Höhlen erkundet (Truhen geöffnet)',s=>s.opened.length,[1,5,10,25]],
 ['guard','🗿','Wächterbezwinger','Höhlenwächter besiegt',s=>s.caveBosses.length,[1,5]],
 ['travel','🧭','Weltenbummler','Orte besucht',s=>s.visited.length,[3,10,25]],
 ['evo','🌟','Verwandlungskünstler','Entwicklungen',s=>s.stats.evolutions,[1,5]],
 ['photo','📷','Fotograf','Arten fotografiert',s=>s.photos.length,[5,15,30]],
 ['trade','🔁','Tauschpartner','Weedmons getauscht',s=>s.stats.trades,[1,5]],
 ['gold','🪙','Schatzmeister','Taler auf einmal besessen',s=>s.gold,[1000,10000]],
 ['night','🌙','Nachtschwärmer','Nachtmonster gefangen',s=>['schattling','mondflatter'].filter(id=>s.caught.includes(id)).length,[1,2]],
 ['hero','🛡️','Held von Sonnenruh','Schattenflaum besiegt',s=>s.stats.boss,[1]],
 ['trainer','🤝','Trainerprofi','Trainer besiegt',s=>s.stats.trainers,[1,10,50]],
 ['fish','🎣','Angler','Weedmons beim Angeln gefangen',s=>s.stats.fished,[1,10,30]],
 ['nebel','🌫️','Nebelbrecher','Team Nebelkralle besiegt',s=>s.stats.morgrim,[1]]
];
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'];
function achievements(state){
 const out=[];
 for(const [id,icon,name,desc,value,goals] of ACH){const v=value(state);goals.forEach((goal,i)=>out.push({key:id+i,icon,name:goals.length>1?name+' '+ROMAN[i]:name,desc:goal+' '+desc,goal,value:Math.min(v,goal),done:v>=goal,reward:25*(i+1)*(goal>=100?2:1)}));}
 return out;
}
function unlockAchievements(state){
 const fresh=[];
 for(const a of achievements(state))if(a.done&&!state.achievements.includes(a.key)){state.achievements.push(a.key);state.gold+=a.reward;fresh.push(a);}
 return fresh;
}
/* Trainer an den Wegen */
const TRAINER_CLASSES=[
 {title:'Käfersammler',types:['Insekt'],names:['Paul','Linus','Mats','Jonte']},
 {title:'Anglerin',types:['Wasser'],names:['Marie','Tilda','Ronja','Ella']},
 {title:'Wanderer',types:null,names:['Erik','Jannis','Theo','Bastian']},
 {title:'Bergsteigerin',types:['Stein','Luft'],names:['Frida','Hanna','Kira','Luise']},
 {title:'Gärtner',types:['Natur'],names:['Oskar','Henri','Malte','Fiete']},
 {title:'Feuerspuckerin',types:['Feuer'],names:['Zoe','Nina','Leni','Mia']},
 {title:'Forscherin',types:null,names:['Ida','Clara','Wiebke','Romy']},
 {title:'Eisläufer',types:['Eis'],names:['Sven','Nils','Lasse','Ole']},
 {title:'Elektrikerin',types:['Elektro'],names:['Jule','Pia','Carla','Ina']},
 {title:'Vogelfreund',types:['Luft'],names:['Anton','Emil','Kalle','Moritz']}
];
const TRAINER_LINES=['Hey, du da! Unsere Blicke haben sich getroffen. Das heißt: Kampf!','Ich trainiere schon den ganzen Tag. Zeig mal, was du drauf hast!','Halt! Niemand kommt hier vorbei, ohne gegen mich zu kämpfen.','Endlich ein Gegner! Ich hab mich schon gelangweilt.','Meine Weedmons sind bereit. Sind deine es auch?'];
const POOL_BY_TYPE=t=>Object.keys(SPECIES).filter(id=>SPECIES[id].type===t&&!SPECIES[id].boss&&!SPECIES[id].fishOnly&&!SPECIES[id].starter&&!SPECIES[id].legendary&&!SPECIES[id].elite&&!SPECIES[id].meteorOnly&&!SPECIES[id].fusionOnly&&!SPECIES[id].mythical);
function roadTrainer(t,level){
 const r=n=>((Math.imul(t.seed+n*7919,2654435761)>>>0)%100000)/100000;
 const cls=TRAINER_CLASSES[Math.floor(r(1)*TRAINER_CLASSES.length)];
 const size=1+Math.floor(r(2)*3),team=[];
 for(let i=0;i<size;i++){
  const type=cls.types?cls.types[Math.floor(r(10+i)*cls.types.length)]:TYPES[Math.floor(r(10+i)*TYPES.length)];
  const pool=POOL_BY_TYPE(type).filter(id=>(SPECIES[id].minLevel||1)<=level&&(!SPECIES[id].from||level>=14));
  team.push({species:pool[Math.floor(r(20+i)*pool.length)],level:Math.max(2,level+i-1)});
 }
 return {kind:'road',key:t.key,leader:cls.title+' '+cls.names[Math.floor(r(3)*cls.names.length)],title:cls.title,team,level,intro:TRAINER_LINES[Math.floor(r(4)*TRAINER_LINES.length)],reward:40+level*8,pal:{shirt:['#c9573f','#3f8fc9','#6fae4e','#d9a53f','#8a6ab8'][Math.floor(r(5)*5)],hair:['#3a2b26','#c0643f','#e1b65a','#5d4035'][Math.floor(r(6)*4)],skin:['#efc6a0','#c99673','#e2b893','#a8754f'][Math.floor(r(7)*4)],pants:'#3d3550',trim:'#e9e0b8',hat:r(8)<0.3?'#c8a05a':null}};
}
/* Team Nebelkralle */
const NEBEL_PAL={shirt:'#4a3a6a',trim:'#c9c9d8',hair:'#2a2230',skin:'#e2b893',pants:'#2a2230',hat:'#6a6a7a'};
/* Rivale Kai: taucht zu bestimmten Meilensteinen auf, sein Team wächst mit deinem mit */
const RIVAL_NAME='Kai',RIVAL_LINE=['glutling','sturmfalke','blubbi','kieselkatz','voltmaus','leafenn'];
const RIVAL_CH=[
 {need:s=>s.wins>=5,title:'Erste Begegnung',intro:'Hey, du! Du bist der neue Trainer aus Sonnenruh, oder? Ich bin Kai! Ich werde der beste Trainer des ganzen Landes – und du bist mein erster echter Gegner!',win:'Was?! Okay … das war Glück. Ich trainiere, und dann sehen wir uns wieder!',lose:'Ha! Wusste ich es doch. Trainier mal ein bisschen mehr!',msg:'Hey, hier ist Kai! Ich hab mir deine Nummer besorgt 😄 Nächstes Mal gewinne ich, versprochen!'},
 {need:s=>s.badges.length>=2,title:'Zwei Orden',intro:'Schon zwei Orden? Ich hab auch zwei! Zeig mir, wie stark dein Team geworden ist!',win:'Schon wieder … Du bist echt gut. Aber ich gebe nicht auf!',lose:'Jaaa! Endlich hab ich gewonnen!',msg:'Ich war die ganze Nacht im Wald trainieren. Mein Glutling ist jetzt viel stärker – pass bloß auf!'},
 {need:s=>s.badges.length>=4,title:'Die Last des Vaters',intro:'Ich war in Höhlen und hab Nächte durchtrainiert. Heute gewinne ich – ich muss einfach!',win:'Wie machst du das nur? … Weißt du, mein Vater war früher Arenaleiter. Er sagt, ich bin nicht gut genug.',lose:'Siehst du? Ich bin doch gut genug … oder?',msg:'Sorry, dass ich so komisch war. Mein Vater erwartet einfach so viel. Du bist der Einzige, der mich wirklich fordert.'},
 {need:s=>s.badges.length>=8,title:'Versuchung im Nebel',intro:'Team Nebelkralle sucht starke Trainer … Die sagen, bei ihnen wird man schneller stark. Vielleicht gehe ich zu ihnen. Aber erst kämpfe ich gegen dich!',win:'Du hast recht … Stärke ohne Herz bringt gar nichts. Ich gehe nicht zu Nebelkralle. Danke.',lose:'Siehst du, ich bin stark genug! … Aber irgendwie fühlt es sich falsch an.',msg:'Ich hab Nebelkralle abgesagt. Mein Team und ich schaffen das auf unsere Art. 💪'},
 {need:s=>s.badges.length>=12,title:'Stolzer Vater',intro:'Ich hab meinem Vater meine Orden gezeigt. Er war stolz auf mich! Und jetzt: unser bisher größter Kampf!',win:'Du bist echt der Beste, den ich kenne. Danke, dass du mein Rivale bist, Partner.',lose:'Zum ersten Mal fühlt sich ein Sieg richtig an. Danke!',msg:'Mein Vater will dich kennenlernen 😅 Er meint, wer mich so oft besiegt, muss was Besonderes sein.'},
 {need:s=>s.badges.length>=20,title:'Das Rivalen-Finale',intro:'Heute ist es so weit. Kein Zurückhalten mehr – volle Kraft, alles was wir haben! Bist du bereit?',win:'Freunde und Rivalen – für immer. Ich bleibe dir auf den Fersen, versprochen! Hier, das hab ich für dich gefunden.',lose:'Unglaublich … Ich hab dich wirklich geschlagen! Aber ich weiß: Beim nächsten Mal bist du wieder dran.',msg:'Das war der beste Kampf meines Lebens. Ich trainiere weiter – irgendwann treffen wir uns wieder. Ich freu mich drauf!'}
];
function rivalDue(state){
 const r=state.rival,ch=r.ch;if(Date.now()<r.next)return null;
 if(ch<RIVAL_CH.length)return RIVAL_CH[ch].need(state)?{ch,...RIVAL_CH[ch]}:null;
 const need=20+(ch-RIVAL_CH.length+1)*15;
 return state.badges.length>=need?{ch,title:'Rückkampf',intro:'Da bist du ja! Ich habe wieder trainiert – noch härter als je zuvor. Rückkampf?',win:'Immer noch zu stark … Bis zum nächsten Mal, Partner!',lose:'Ha! Diesmal geht der Punkt an mich!',msg:'Guter Kampf! Ich melde mich, wenn ich noch stärker bin. 😎'}:null;
}
function evolvedFor(species,level){let s=species,guard=0;while(SPECIES[s]?.evolve&&level>=SPECIES[s].evolve.level&&guard++<6)s=SPECIES[s].evolve.into;return s;}
function rivalTrainer(state,due){
 const top=Math.max(...[...state.team,...state.reserve].map(m=>m.level),5),size=Math.min(6,2+due.ch),ace=top+(due.ch>=5?3:1);
 const team=[];for(let i=0;i<size;i++){const lvl=Math.max(3,i===0?ace:ace-2-Math.floor((size-1-i)/2));team.push({species:evolvedFor(RIVAL_LINE[i],lvl),level:lvl});}
 team.push(team.shift());
 return {kind:'rival',key:'rival'+due.ch,leader:'Rivale '+RIVAL_NAME,team,level:ace,intro:due.intro,reward:300+due.ch*250,ch:due.ch,title:due.title,win:due.win,lose:due.lose,msg:due.msg,pal:{hair:'#c94a2a',skin:'#f0c8a0',shirt:'#2a5a9a',pants:'#2a2a3a',hat:'#d9a63f',trim:'#ffffff'}};
}
function rivalBeaten(state,tr){
 if(tr.ch!==state.rival.ch)return null;
 state.rival.ch++;state.rival.next=Date.now()+10*60000;state.rival.wins++;
 let egg=false;if(tr.ch===RIVAL_CH.length-1){state.items.sternbonbon=Math.min(ITEM_MAX,(state.items.sternbonbon||0)+10);if(state.eggs.length<EGG_MAX){const pool=eggPool();state.eggs.push({id:Date.now()%1e9,species:pool[Math.floor(Math.random()*pool.length)],steps:EGG_STEPS,shiny:Math.random()<0.25});egg=true;}}
 message(state,'rival'+tr.ch,'Rivale '+RIVAL_NAME,tr.title,tr.msg);
 return {final:tr.ch===RIVAL_CH.length-1,egg};
}
function rivalLost(state){state.rival.next=Date.now()+5*60000;state.rival.losses++;}
/* Eigenes Zuhause: Grundstück mit Haus, Beeten, Deko und Weedmon-Bewohnern – in 4 Stufen ausbaubar */
const HOME_LEVELS=[null,
 {name:'Kleines Grundstück',price:5000,w:9,h:7,beds:2,residents:3,deco:4,house:[4,3]},
 {name:'Gartenhaus',price:15000,w:11,h:8,beds:4,residents:5,deco:8,house:[4,3]},
 {name:'Landhaus',price:40000,w:13,h:9,beds:6,residents:8,deco:12,house:[5,3]},
 {name:'Anwesen',price:100000,w:15,h:10,beds:9,residents:12,deco:18,house:[6,4]}];
const SEEDS={
 rotbeere:{name:'Rotbeere',icon:'🍓',price:60,min:10,yield:{potion:2},text:'Wird zu 2 Tränken.'},
 blaukraut:{name:'Blaukraut',icon:'🌿',price:150,min:25,yield:{superpotion:1,antidote:1},text:'Wird zu 1 Supertrank + 1 Gegengift.'},
 goldbeere:{name:'Goldbeere',icon:'🟡',price:300,min:45,gold:[400,650],text:'Lässt sich für 400–650 Taler verkaufen.'},
 sternfrucht:{name:'Sternfrucht',icon:'⭐',price:900,min:180,yield:{sternbonbon:1},bonus:'sternbonbon',text:'Wird zu 1 Sternbonbon (20 % Chance auf 2).'}
};
const DECOS={
 blumen:{name:'Blumenbeet',icon:'🌷',price:200},zaunfahne:{name:'Wimpel',icon:'🚩',price:300},bank:{name:'Bank',icon:'🪑',price:400},
 laterne:{name:'Laterne',icon:'🏮',price:500},pilzring:{name:'Pilzring',icon:'🍄',price:600},baum:{name:'Obstbaum',icon:'🌳',price:800},
 huette:{name:'Weedmon-Hütte',icon:'🛖',price:1200},brunnen:{name:'Brunnen',icon:'⛲',price:1500},teich:{name:'Teich',icon:'💧',price:2500},statue:{name:'Statue',icon:'🗿',price:3000}
};
function homeInfo(state){return HOME_LEVELS[state.home.level]||null;}
function homeBuy(state){const lv=state.home.level+1,L=HOME_LEVELS[lv];if(!L||state.gold<L.price)return false;state.gold-=L.price;state.home.level=lv;while(state.home.beds.length<L.beds)state.home.beds.push({seed:'',t:0});return true;}
function bedReady(bed,now=Date.now()){return !!bed.seed&&now-bed.t>=SEEDS[bed.seed].min*60000;}
function homePlant(state,i,seed){const b=state.home.beds[i],S=SEEDS[seed];if(!b||b.seed||!S||state.gold<S.price)return false;state.gold-=S.price;b.seed=seed;b.t=Date.now();return true;}
function homeHarvest(state,i,random=Math.random){
 const b=state.home.beds[i];if(!b||!bedReady(b))return null;const S=SEEDS[b.seed],got=[];
 if(S.gold){const g=S.gold[0]+Math.floor(random()*(S.gold[1]-S.gold[0]+1));state.gold+=g;got.push(g+' Taler');}
 for(const [id,c0] of Object.entries(S.yield||{})){const c=c0+(S.bonus===id&&random()<.2?1:0);state.items[id]=Math.min(ITEM_MAX,(state.items[id]||0)+c);got.push(c+'× '+ITEMS[id].name);}
 b.seed='';b.t=0;state.stats.harvests=(state.stats.harvests||0)+1;return got;
}
function homeFree(state,x,y){
 const L=homeInfo(state);if(!L||x<1||y<1||x>=L.w-1||y>=L.h-1)return false;
 if(x<1+L.house[0]&&y<1+L.house[1])return false;
 const door=1+Math.floor(L.house[0]/2);if(x===door&&y>=1+L.house[1])return false;
 if(homeBedSpots(L).some(([bx,by])=>bx===x&&by===y))return false;
 return !state.home.deco.some(d=>d.x===x&&d.y===y);
}
function homeBedSpots(L){const out=[];for(let i=0;i<L.beds;i++)out.push([L.w-2-(i%3)*2,L.h-2-Math.floor(i/3)*2]);return out;}
function homeDecoBuy(state,id,x,y){const D=DECOS[id],L=homeInfo(state);if(!D||!L||state.home.deco.length>=L.deco||state.gold<D.price||!homeFree(state,x,y))return false;state.gold-=D.price;state.home.deco.push({id,x,y});return true;}
function homeDecoRemove(state,x,y){const i=state.home.deco.findIndex(d=>d.x===x&&d.y===y);if(i<0)return false;const d=state.home.deco.splice(i,1)[0];state.gold+=Math.floor(DECOS[d.id].price/2);return true;}
function homeToggleResident(state,id){
 const L=homeInfo(state),r=state.home.residents;if(!L)return false;
 if(r.includes(id)){state.home.residents=r.filter(x=>x!==id);return true;}
 if(r.length>=L.residents||!state.reserve.some(m=>m.id===id))return false;r.push(id);return true;
}
function homeVisit(state){
 const day=Math.floor(Date.now()/86400000);state.home.residents=state.home.residents.filter(id=>state.reserve.some(m=>m.id===id));
 if(state.home.visitDay===day)return 0;state.home.visitDay=day;let n=0;
 for(const id of state.home.residents){const m=state.reserve.find(x=>x.id===id);if(m){befriend(m,3);n++;}}return n;
}
/* Tagesbonus: jeden Tag einmal abholen, Tag 7 ist der große Bonus; wer einen Tag auslässt, beginnt wieder bei Tag 1 */
const DAILY=[
 {gold:300,text:'300 Taler'},{stones:5,text:'5 Fangsteine'},{items:{superpotion:3},text:'3 Supertränke'},{gold:800,text:'800 Taler'},
 {items:{superstone:3},text:'3 Supersteine'},{items:{sternbonbon:2},text:'2 Sternbonbons'},
 {gold:2500,items:{sternbonbon:3},egg:true,text:'2500 Taler, 3 Sternbonbons + seltenes Ei',big:true}];
const today=()=>Math.floor((Date.now()+3600000)/86400000);
function dailyStatus(state,day=today()){
 const d=state.daily,claimed=d.day===day,cont=d.day===day-1;const streak=claimed||cont?d.streak:0;
 return {claimed,index:claimed?(streak-1)%7:streak%7,streak,broken:!claimed&&!cont&&d.streak>0};
}
function dailyClaim(state,day=today(),random=Math.random){
 const st=dailyStatus(state,day);if(st.claimed)return null;const r=DAILY[st.index];
 if(r.gold)state.gold+=r.gold;if(r.stones)state.stones=Math.min(ITEM_MAX,state.stones+r.stones);
 for(const [id,c] of Object.entries(r.items||{}))state.items[id]=Math.min(ITEM_MAX,(state.items[id]||0)+c);
 let egg=false;if(r.egg&&state.eggs.length<EGG_MAX){const pool=eggPool();state.eggs.push({id:Date.now()%1e9,species:pool[Math.floor(random()*pool.length)],steps:EGG_STEPS,shiny:random()<0.25});egg=true;}
 else if(r.egg)state.items.sternbonbon=Math.min(ITEM_MAX,(state.items.sternbonbon||0)+3);
 state.daily={day,streak:st.streak+1,best:Math.max(state.daily.best||0,st.streak+1)};state.stats.dailies++;
 return {...r,index:st.index,egg};
}
function villain(kind,key,level){
 const T={
  grunt:{leader:'Nebelkralle-Rüpel',team:[['schattling',0],['kieselkatz',1]],intro:'Hehehe! Team Nebelkralle übernimmt diese Stadt. Verschwinde, oder ich mach dich nebelig!',reward:120},
  commander:{leader:'Kommandantin Vesna',team:[['mondflatter',1],['glutkeiler',2],['donnerigel',3]],intro:'Du bist also das Kind, das meine Rüpel verprügelt. Jetzt lernst du Team Nebelkralle richtig kennen!',reward:400},
  morgrim:{leader:'Nebelfürst Morgrim',team:[['schattling',2],['gletscherrobbe',3],['wellenhai',4],['glutdrak',5]],intro:'Ich wollte nur, dass das ganze Land im Nebel versinkt. Du kommst zu spät, '+'Held. Oder vielleicht … gerade richtig?',reward:1200}
 }[kind];
 return {kind,key,leader:T.leader,team:T.team.map(([species,plus])=>({species,level:level+plus})),level,intro:T.intro,reward:T.reward,pal:kind==='morgrim'?{...NEBEL_PAL,shirt:'#2a1a3a',hat:'#1a1a1a',trim:'#c9a6e8',beard:true}:kind==='commander'?{...NEBEL_PAL,hair:'#c9c9d8',shirt:'#5a2a4a',hat:null}:NEBEL_PAL};
}
/* Angeln */
const FISH={
 default:['flossling','flossling','teichkroet','sumpflurch','schleimschneck','blubbi','laternfisch'],
 Sumpf:['sumpflurch','sumpflurch','teichkroet','schleimschneck','flossling','laternfisch'],
 Schneefeld:['pingeis','flossling','flockenrobbe','pingeis','laternfisch'],
 'Höhle':['laternfisch','laternfisch','schleimschneck','flossling'],
 Frosthang:['pingeis','flossling','flockenrobbe','laternfisch']
};
// Expansion: keep catch locations compatible with the existing fishing mechanic.
for(const [area,ids] of Object.entries({"default":["perlnudel","muschelkind","schaumrochen","seifenqualle","funkenkoi"],"Sumpf":["perlnudel","muschelkind","schaumrochen","seifenqualle","funkenkoi"],"Schneefeld":["eissprotte"],"Höhle":["perlnudel","funkenkoi","eissprotte"],"Frosthang":["eissprotte"]}))FISH[area].push(...ids);
const REEF_FISH={default:Object.keys(REEF),Sumpf:Object.keys(REEF).filter(id=>REEF[id].reefZone==='marsh'),'Höhle':Object.keys(REEF).filter(id=>REEF[id].reefZone==='deep'),Schneefeld:[],Frosthang:[]};
function fishFor(area,level,random=Math.random){
 const pool=(FISH[area]||FISH.default).filter(id=>(SPECIES[id].minLevel||1)<=level),reef=(REEF_FISH[area]||REEF_FISH.default).filter(id=>(SPECIES[id].minLevel||1)<=level);
 const roll=random(),share=reef.length?0.42:0;
 let species=roll<share?reef[Math.floor(roll/share*reef.length)]:pool[Math.floor((roll-share)/(1-share)*pool.length)];
 if(species==='laternfisch'&&random()<0.6)species='flossling';
 const evo=SPECIES[species].evolve;if(evo&&level>=evo.level&&random()<0.4)species=evo.into;
 return {species,level,shiny:random()<0.015};
}
/* Arenas: every town has a leader of one type with three monsters of that type */
const LEADERS=['Arenaleiterin Wilma','Arenaleiter Bosse','Arenaleiterin Juna','Arenaleiter Ferro','Arenaleiterin Kaja','Arenaleiter Lasse','Arenaleiterin Smilla','Arenaleiter Rune'];
function arenaFor(town,hash){
 const type=TYPES[Math.floor(hash(town.ci,town.cj,801)*TYPES.length)];
 const pool=Object.keys(SPECIES).filter(id=>SPECIES[id].type===type&&!SPECIES[id].boss&&!SPECIES[id].legendary&&!SPECIES[id].elite&&!SPECIES[id].meteorOnly&&!SPECIES[id].fusionOnly&&!SPECIES[id].mythical);
 const dist=Math.abs(town.x-111)+Math.abs(town.y-127),lvl=clamp(dist<=1380?6+Math.floor(dist/20):75+Math.floor((dist-1380)/10),6,MAX_LEVEL-4);
 const base=pool.filter(id=>!SPECIES[id].from&&(SPECIES[id].minLevel||1)<=lvl),evo=pool.filter(id=>SPECIES[id].from&&(SPECIES[id].minLevel||14)<=lvl+4);
 const pickFrom=(list,i)=>list[Math.floor(hash(town.ci+i,town.cj,802)*list.length)%list.length];
 const team=[pickFrom(base,0),pickFrom(base,1),evo.length?pickFrom(evo,2):pickFrom(base,2)].map((id,i)=>({species:id,level:lvl+i*2}));
 return {key:'a'+town.ci+','+town.cj,type,leader:LEADERS[Math.floor(hash(town.ci,town.cj,803)*LEADERS.length)],town:town.label,team,level:lvl};
}
/* Orden-Meilensteine: Belohnung + Titel, sobald die Zahl verschiedener Arena-Orden erreicht ist */
const BADGE_MAX=5000;
const BADGE_MILESTONES=[
 {n:12,title:'Arena-Kenner',gold:1000,items:{sternbonbon:3}},
 {n:25,title:'Arena-Ass',gold:2500,items:{sternbonbon:5,freundkeks:3},egg:true},
 {n:50,title:'Arena-Champion',gold:5000,items:{sternbonbon:8,superstone:20},egg:true},
 {n:100,title:'Großmeister',gold:10000,items:{sternbonbon:15,revive:10},egg:true},
 {n:250,title:'Lebende Legende',gold:25000,items:{sternbonbon:25},egg:true},
 {n:500,title:'Mythos der Arenen',gold:50000,items:{sternbonbon:40},egg:true},
 {n:1000,title:'Unsterblicher Champion',gold:100000,items:{sternbonbon:60},egg:true},
 {n:2500,title:'Weltenbezwinger',gold:250000,items:{sternbonbon:99},egg:true},
 {n:5000,title:'Herr aller Arenen',gold:500000,items:{sternbonbon:99},egg:true}
];
function badgeCount(state){return new Set(state.badges.map(b=>b.key)).size;}
function badgeTitle(state){const n=badgeCount(state);let t='';for(const m of BADGE_MILESTONES)if(n>=m.n)t=m.title;return t;}
function badgeMilestone(state){
 const n=badgeCount(state),m=BADGE_MILESTONES.find(x=>x.n===n);if(!m)return null;
 state.stats.badgeMilestone=state.stats.badgeMilestone||0;if(state.stats.badgeMilestone>=m.n)return null;state.stats.badgeMilestone=m.n;
 state.gold+=m.gold;for(const [id,c] of Object.entries(m.items))state.items[id]=Math.min(ITEM_MAX,(state.items[id]||0)+c);
 let egg=false;if(m.egg&&state.eggs.length<EGG_MAX){const pool=eggPool();state.eggs.push({id:Date.now()%1e9,species:pool[Math.floor(Math.random()*pool.length)],steps:EGG_STEPS,shiny:Math.random()<0.25});egg=true;}
 return {...m,egg};
}
function addBadge(state,arena){if(state.badges.some(b=>b.key===arena.key))return false;if(state.badges.length>=BADGE_MAX)return false;state.badges.push({key:arena.key,type:arena.type,town:arena.town,leader:arena.leader,t:Date.now()});return true;}
/* ---------- Kopfgeld-Brett ---------- */
const BOUNTY_TITLES=['Narbe','Grimmzahn','Schattenauge','Eisenhaut','Flinkfuß','Donnerbart','Nachtkralle','Wirbelwind','Rotauge','Dornrücken','Steinbrecher','Nebelgeist'];
const BOUNTY_MAX=3;
function bountyHash(str){let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;}
/* Gerüchte: Leute in entfernten Orten verraten, wo sie ein seltenes oder legendäres Weedmon gesehen haben */
const RUMOR_MAX=3,RUMOR_DAYS=3,RUMOR_FAR=180;
function rumorPools(){if(!rumorPools.c){const ok=s=>!s.boss&&!s.starter&&!s.fishOnly&&!s.meteorOnly&&!s.fusionOnly&&(!s.legendLine||!s.from);rumorPools.c={leg:ORDER.filter(id=>SPECIES[id].legendary&&ok(SPECIES[id])),elite:ORDER.filter(id=>SPECIES[id].elite&&ok(SPECIES[id]))};}return rumorPools.c;}
function rumorOffer(state,seed,town,place){
 if(!town||state.rumors.length>=RUMOR_MAX||Math.hypot(town.x-111,town.y-130)<RUMOR_FAR)return null;
 const day=Math.floor(Date.now()/86400000),key='r'+((seed>>>0)%1e8)+'-'+day,h=bountyHash(key);
 if(h%100>=22||state.rumorDone.includes(key)||state.rumors.some(r=>r.key===key))return null;
 const P=rumorPools(),leg=(h>>>7)%100<35&&P.leg.length,pool=leg?P.leg:P.elite;if(!pool.length)return null;
 const spot=place(h);if(!spot)return null;const species=pool[(h>>>3)%pool.length];
 return {key,species,level:clamp(Math.max(SPECIES[species].minLevel||1,spot.level+(leg?12:8)),10,MAX_LEVEL),x:spot.x,y:spot.y,town:String(town.label||'').slice(0,40),legendary:!!leg};
}
function rumorAccept(state,r){if(!r||state.rumors.length>=RUMOR_MAX||state.rumors.some(x=>x.key===r.key))return false;state.rumors.push({key:r.key,species:r.species,level:r.level,x:r.x,y:r.y,town:r.town,t:Date.now()});return true;}
function rumorDone(state,key){const n=state.rumors.length;state.rumors=state.rumors.filter(r=>r.key!==key);if(state.rumors.length<n){state.rumorDone.push(key);state.rumorDone=state.rumorDone.slice(-200);return true;}return false;}
function rumorsExpire(state){const now=Date.now(),n=state.rumors.length;state.rumors=state.rumors.filter(r=>now-r.t<RUMOR_DAYS*86400000);return n-state.rumors.length;}
function bountyPool(){return ORDER.filter(id=>{const s=SPECIES[id];return !s.meteorOnly&&!s.fusionOnly&&!s.boss&&!s.starter&&!s.fishOnly&&!s.evolve&&!s.legendary&&!s.elite&&!s.minLevel;});}
function bountyOffers(state,town,day,place){
 const pool=bountyPool(),out=[];
 for(let i=0;i<3;i++){
  const key=town.key+'~'+day+'~'+i,h=bountyHash(key);
  if(state.bountyDone.includes(key))continue;
  const species=pool[h%pool.length],spot=place(h);if(!spot)continue;
  const level=clamp(spot.level+6+(h>>>8)%5,8,MAX_LEVEL);
  out.push({key,species,level,x:spot.x,y:spot.y,title:BOUNTY_TITLES[(h>>>4)%BOUNTY_TITLES.length],town:String(town.label).slice(0,40),reward:60+level*14,item:level>=25?'superstone':'hyperpotion',taken:state.bounties.some(b=>b.key===key)});
 }
 return out;
}
function acceptBounty(state,b){
 if(state.bounties.length>=BOUNTY_MAX||state.bounties.some(x=>x.key===b.key)||state.bountyDone.includes(b.key))return false;
 state.bounties.push({key:b.key,species:b.species,level:b.level,x:b.x,y:b.y,title:b.title,town:b.town,reward:b.reward,item:b.item});return true;
}
function completeBounty(state,key){
 const b=state.bounties.find(x=>x.key===key);if(!b)return null;
 state.bounties=state.bounties.filter(x=>x!==b);state.bountyDone.push(key);state.bountyDone=state.bountyDone.slice(-300);
 state.gold+=b.reward;state.items[b.item]=(state.items[b.item]||0)+1;state.stats.bounties=(state.stats.bounties||0)+1;
 return b;
}
function dropBounty(state,key){const n=state.bounties.length;state.bounties=state.bounties.filter(x=>x.key!==key);return state.bounties.length<n;}
/* Feld-Fähigkeiten: passende Weedmons im Team (ab Lv 12) räumen Hindernisse weg */
const FIELD={
 cut:{name:'Zerschneiden',obstacle:'Dickicht',types:['Natur','Insekt'],verb:'zerschneidet das Dickicht',icon:'🌿'},
 smash:{name:'Zertrümmern',obstacle:'rissiger Fels',types:['Stein','Eis'],verb:'zertrümmert den Felsen',icon:'🪨'},
 burn:{name:'Verbrennen',obstacle:'Dornenranken',types:['Feuer','Elektro'],verb:'verbrennt die Dornenranken',icon:'🔥'}};
const FIELD_LEVEL=12;
function fieldHelper(state,kind){const F=FIELD[kind];if(!F)return null;return state.team.filter(m=>m.hp>0&&m.level>=FIELD_LEVEL&&F.types.includes(SPECIES[m.species].type)).sort((a,b)=>b.level-a.level)[0]||null;}
function fieldClear(state,id){if(state.cleared.includes(id))return false;state.cleared.push(id);if(state.cleared.length>3000)state.cleared.shift();state.stats.secrets++;return true;}
function secretLoot(key,level){
 const h=[...key].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261),items={stone:3};
 const pool=[['superpotion',2],['superstone',3],['revive',2],['freundkeks',1],['sternbonbon',1]];
 for(let i=0;i<2;i++){const [id,c]=pool[(h>>>(i*5))%pool.length];items[id]=(items[id]||0)+c;}
 return {gold:150+level*14+(h%7)*25,items};
}
function chestLoot(key,level){
 if(key.startsWith('sec:'))return secretLoot(key,level);
 const h=[...key].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);
 const items=['superpotion','superstone','revive','potion'];
 return {gold:40+level*6,items:{[items[h%items.length]]:1+(h>>3)%2,stone:2}};
}
function openChest(state,key,level){
 if(state.opened.includes(key))return null;
 const loot=chestLoot(key,level);state.opened.push(key);state.gold+=loot.gold;
 for(const [k,v] of Object.entries(loot.items)){if(k==='stone')state.stones=Math.min(ITEM_MAX,state.stones+v);else state.items[k]=Math.min(ITEM_MAX,state.items[k]+v);}
 return loot;
}
// House finds are independent of cave chests and are consumed once per save.
function claimHouseLoot(state,entry){
 if(!entry||typeof entry.id!=='string'||!/^h:-?\d{1,8},-?\d{1,8}:[01]:(gold|item|chest|rare)$/.test(entry.id)||!entry.reward)return null;
 const obtained=state.houseLoot||(state.houseLoot=[]);if(obtained.includes(entry.id))return null;
 const gold=Math.min(Math.max(0,999999-state.gold),Math.max(0,Math.floor(entry.reward.gold||0))),items={};
 for(const [id,n] of Object.entries(entry.reward.items||{})){
  if(!Object.prototype.hasOwnProperty.call(ITEMS,id)||!Number.isInteger(n)||n<=0)continue;
  const before=id==='stone'?state.stones:(state.items[id]||0),gain=Math.min(n,Math.max(0,ITEM_MAX-before));
  if(gain){items[id]=gain;if(id==='stone')state.stones+=gain;else state.items[id]=before+gain;}
 }
 if(!gold&&!Object.keys(items).length)return null;
 state.gold+=gold;obtained.push(entry.id);return {gold,items};
}
function visit(state,key){if(state.visited.includes(key))return false;state.visited.push(key);return true;}
function buy(state,item,count=1){
 const data=ITEMS[item];
 if(!data||!Number.isInteger(count)||count<1)return false;
 const cost=data.price*count;
 if(state.gold<cost)return false;
 if(item==='stone'){if(state.stones+count>ITEM_MAX)return false;state.stones+=count;}
 else{if(state.items[item]+count>ITEM_MAX)return false;state.items[item]+=count;}
 state.gold-=cost;return true;
}
function useItem(state,item,mon){
 if(!mon||!(state.items[item]>0))return false;
 const it=ITEMS[item];if(!it)return false;
 if(it.kind==="combatStone")return teachStone(state,mon.id,item).ok;
 if(it.kind==='status'){if(!mon.status||mon.hp<=0||(it.cures!=='all'&&it.cures!==mon.status))return false;delete mon.status;state.items[item]--;return true;}
 const max=maxHP(mon.species,mon.level);
 if(it.kind==='heal'){
  if(mon.hp<=0||mon.hp>=max)return false;
  mon.hp=Math.min(max,mon.hp+Math.round(it.heal*(natureOf(mon)==='verfressen'?1.3:1)));befriend(mon,2);
 }else if(item==='revive'){
  if(mon.hp>0)return false;
  mon.hp=Math.ceil(max/2);
 }else if(it.kind==='level'){
  if(mon.hp<=0||mon.level>=MAX_LEVEL)return false;
  gainXP(mon,threshold(mon.level)-mon.xp);
 }else if(it.kind==='friend'){
  if((mon.friend|0)>=FRIEND_MAX)return false;
  const old=friendTier(mon);mon.friend=Math.min(FRIEND_MAX,(mon.friend|0)+40);if(old<4&&friendTier(mon)>=4)fillMoveSlots(mon,[specialMove(mon)]);
 }else return false;
 state.items[item]--;return true;
}
/* Quests: each has a progress counter. Counters marked relative count from the moment the quest is accepted. */
const QUESTS=[
 {title:'Erste Kämpfe',giver:'ruben',need:3,relative:true,count:s=>s.wins,goal:'Gewinne Kämpfe gegen wilde Weedmons',offer:'Die wilden Weedmons rund um Sonnenruh sind munterer als sonst. Zeig mir, dass du und dein Partner zusammenhaltet: Gewinne drei Kämpfe!',done:'Ausgezeichnet! Ihr seid ein richtiges Team. Nimm das als Belohnung.',reward:{gold:60,items:{potion:2}}},
 {title:'Sammelfieber',giver:'ruben',need:4,count:s=>s.caught.length,goal:'Besitze verschiedene Weedmon-Arten',offer:'Ein guter Abenteurer kennt viele Arten. Fange so viele verschiedene Weedmons, dass du vier Arten besitzt. Die Bestiarium-App auf deinem Handy hilft dir dabei.',done:'Vier Arten! Dein Weedmon-Dex füllt sich. Diese Supersteine werden dir helfen.',reward:{gold:40,items:{superstone:3}}},
 {title:'Verwandlung',giver:'ruben',need:1,relative:true,count:s=>s.stats.evolutions,goal:'Lass ein Weedmon sich entwickeln',offer:'Manche Weedmons verwandeln sich, wenn sie stark genug werden. Trainiere ein Weedmon, bis es sich entwickelt. Starter schaffen das ab Level 9.',done:'Was für eine prächtige Verwandlung! Jetzt seid ihr bereit für etwas Großes.',reward:{gold:100,items:{superpotion:2}}},
 {title:'Schatten im Mooswald',giver:'ruben',need:1,relative:true,count:s=>s.stats.boss,goal:'Besiege den Schattenflaum im Mooswald',offer:'Seit Tagen liegt ein Schatten über dem Mooswald im Nordwesten. Folge dem Pfad nach Westen. Dort wartet der Schattenflaum. Heile dein Team vorher bei Lina!',done:'Der Mooswald ist wieder hell! Ganz Sonnenruh ist dir dankbar, Held.',reward:{gold:250,items:{revive:2}}},
 {title:'Weedmon-Forscher',giver:'ruben',need:15,count:s=>s.caught.length,goal:'Besitze verschiedene Weedmon-Arten',offer:'Weißt du, wie viele Weedmon-Arten es inzwischen gibt? Ich habe gehört, im verschneiten Frosthang im Norden und in der heißen Glutsenke im Süden leben ganz neue Arten. Bring deinen Weedmon-Dex auf 15 gefangene Arten!',done:'Fünfzehn Arten! Du bist ein echter Weedmon-Forscher. Hier, die hast du dir verdient.',reward:{gold:300,items:{superstone:5,superpotion:2}}},
 {title:'Weltenbummler',giver:'ruben',need:3,count:s=>s.visited.length,goal:'Besuche fremde Dörfer oder Städte',offer:'Hinter den Grenzen unseres Tals geht die Welt immer weiter! Folge den Straßen und besuche drei andere Dörfer oder Städte.',done:'Drei neue Orte! Erzähl mir später mehr davon. Hier, für die nächste Reise.',reward:{gold:200,items:{potion:5,revive:2}}},
 {title:'Höhlenforscher',giver:'ruben',need:2,count:s=>s.opened.length,goal:'Öffne Schatztruhen in Höhlen',offer:'In den Bergen gibt es dunkle Höhlen. Man sagt, ganz hinten in jeder Höhle steht eine Schatztruhe. Öffne zwei davon!',done:'Du hast wirklich Mut! Mit dieser Ausrüstung kommst du überall hin.',reward:{gold:400,items:{superstone:5,superpotion:3}}},
 {title:'Ärger in der Stadt',giver:'ruben',need:3,relative:true,count:s=>s.stats.grunts,goal:'Besiege Rüpel von Team Nebelkralle in den Städten',offer:'Ich habe beunruhigende Nachrichten. Eine Bande namens <strong>Team Nebelkralle</strong> taucht in den Städten auf und bedroht die Leute. Ihre Rüpel stehen mitten auf den Plätzen. Jag drei von ihnen davon!',done:'Drei Rüpel weniger! Aber die Bande hat eine Anführerin. Sie soll sich in Bärenburg im Osten herumtreiben …',reward:{gold:300,items:{hyperpotion:3}}},
 {title:'Die Kommandantin',giver:'ruben',need:1,relative:true,count:s=>s.stats.commander,goal:'Besiege Kommandantin Vesna in Bärenburg',offer:'Kommandantin Vesna führt die Rüpel an. Man hat sie auf dem Marktplatz von <strong>Stadt Bärenburg</strong> östlich von hier gesehen. Sei vorsichtig, ihre Weedmons sind stark!',done:'Du hast Vesna besiegt! Sie hat verraten, wer hinter allem steckt: der Nebelfürst Morgrim. Er versteckt sich am Ende des alten Pfads im Mooswald …',reward:{gold:500,items:{revive:3}}},
 {title:'Der Nebelfürst',giver:'ruben',need:1,relative:true,count:s=>s.stats.morgrim,goal:'Besiege Nebelfürst Morgrim im Mooswald',offer:'Jetzt gilt es. Folge dem alten Pfad im Mooswald ganz nach Westen bis zu seinem Ende. Dort wartet der Nebelfürst Morgrim mit vier starken Weedmons. Heile dein Team und nimm genug Tränke mit!',done:'Der Nebel lichtet sich! Team Nebelkralle ist geschlagen, und die Menschen in allen Städten feiern dich. Du bist ein wahrer Held, '+'aber die Welt ist groß. Es gibt noch viel zu entdecken!',reward:{gold:2000,items:{superpotion:5,superstone:5}}}
];
function questInfo(state){
 const q=QUESTS[state.quest.index];
 if(!q)return {finished:true};
 const raw=q.count(state)-(q.relative?state.quest.base:0);
 const progress=clamp(raw,0,q.need);
 return {quest:q,index:state.quest.index,accepted:state.quest.accepted,progress,complete:state.quest.accepted&&progress>=q.need};
}
function acceptQuest(state){
 const q=QUESTS[state.quest.index];if(!q||state.quest.accepted)return false;
 state.quest.accepted=true;state.quest.base=q.count(state);return true;
}
function completeQuest(state){
 const info=questInfo(state);if(!info.complete)return null;
 const r=info.quest.reward;state.gold+=r.gold||0;
 for(const [item,count] of Object.entries(r.items||{}))state.items[item]=Math.min(ITEM_MAX,state.items[item]+count);
 state.quest={index:state.quest.index+1,accepted:false,base:0};
 return r;
}
/* Hauptaufgaben von Ruben laufen zusätzlich als Nachricht – Abgabe per „Erledigt“ im Handy */
const plain=t=>String(t||'').replace(/<[^>]+>/g,'');
function storyId(state){return 'story'+state.quest.index;}
function storyEnsure(state){
 for(const m of state.messages)if(m.id.startsWith('story')&&!m.done&&+m.id.slice(5)<state.quest.index){m.done='Danke! Das hast du schon bei mir im Dorf abgegeben. ✅';}
 const info=questInfo(state);if(info.finished||!info.accepted)return null;
 const q=info.quest;message(state,storyId(state),'Ältester Ruben','⭐ Hauptaufgabe: '+q.title,plain(q.offer).slice(0,420)+' Ziel: '+q.goal+'. Schreib mir „Erledigt“, wenn du es geschafft hast – du kannst aber auch bei mir in Sonnenruh vorbeikommen.');
 return storyId(state);
}
function storyClaim(state,id){
 if(id!==storyId(state))return null;const info=questInfo(state);if(!info.complete)return null;
 const q=info.quest,r=completeQuest(state);
 const rw=[r.gold?r.gold+' Taler':'',...Object.entries(r.items||{}).map(([k,v])=>v+'× '+(ITEMS[k]?ITEMS[k].name:k))].filter(Boolean).join(', ');
 const next=QUESTS[state.quest.index];if(next)acceptQuest(state);
 const txt=plain(q.done)+(rw?' Deine Belohnung: '+rw+'.':'')+(next?' Und ich habe gleich die nächste Aufgabe für dich – schau in deine Nachrichten!':' Du hast alle meine Aufgaben erfüllt. Ich bin stolz auf dich!');
 const m=state.messages.find(x=>x.id===id);if(m){m.done=txt.slice(0,400);m.read=true;}
 storyEnsure(state);return {...r,text:txt};
}
const BOSS={x:78,y:100,species:'schattenflaum',level:12,key:'boss'};
function storyStep(state){const q=questInfo(state);return !q.finished&&q.accepted&&!q.complete?q.index:-1;}
function bossActive(state){const q=questInfo(state);return !q.finished&&q.index===3&&q.accepted&&!q.complete;}
const fixed=[
 {x:117,y:124,species:'minzhopp',level:2},
 {x:103,y:124,species:'honigwirr',level:2},
 {x:122,y:134,species:'pilzknirps',level:3},
 {x:107,y:137,species:'mooskrabb',level:3},
 {x:111,y:110,species:'daemmerflaum',level:4}
];
const POOLS={
 Silberfluss:['teichkroet','teichkroet','schleimschneck','schleimschneck','honigwirr','minzhopp','mooskrabb','flockenrobbe','flossling','flossling','sumpflurch'],
 Mooswald:['pilzknirps','pilzknirps','mooskrabb','daemmerflaum','rankennatter','rankennatter','hornkaefer','glimmraupe','eichhorni','rindenbaer'],
 'Südwald':['pilzknirps','daemmerflaum','minzhopp','rankennatter','hornkaefer','hornkaefer','glimmraupe','glutferkel','eichhorni','florelle'],
 Ostweiden:['wolkenschaf','wolkenschaf','zitterigel','zitterigel','sturmfalke','kieselkatz','honigwirr','felsbrock','felsbock','sturmling'],
 Frosthang:['flockenrobbe','flockenrobbe','raureiffuchs','raureiffuchs','wolkenschaf','sturmfalke','kieselkatz','felsbrock','pingeis','pingeis','kristallis'],
 Glutsenke:['glutferkel','glutferkel','felsbrock','felsbrock','kieselkatz','hornkaefer','glimmraupe','zitterigel','magmolch','magmolch','sandskorp'],
 default:['honigwirr','minzhopp','mooskrabb','pilzknirps','glimmraupe','wolkenschaf','zitterigel','teichkroet','eichhorni','florelle','maulwurz'],
 Wiese:['honigwirr','minzhopp','wolkenschaf','glimmraupe','zitterigel','pilzknirps','teichkroet','kieselkatz','maulwurz','florelle'],
 Wald:['pilzknirps','rankennatter','hornkaefer','glimmraupe','minzhopp','daemmerflaum','pilzknirps','leafenn','eichhorni','eichhorni','rindenbaer'],
 Tannenwald:['daemmerflaum','sturmfalke','kieselkatz','pilzknirps','hornkaefer','raureiffuchs','rankennatter','eichhorni','rindenbaer','felsbock'],
 Schneefeld:['flockenrobbe','flockenrobbe','raureiffuchs','raureiffuchs','wolkenschaf','sturmfalke','felsbrock','pingeis','pingeis','kristallis'],
 'Wüste':['glutferkel','felsbrock','kieselkatz','hornkaefer','zitterigel','honigwirr','glutferkel','kaktling','kaktling','sandskorp','sandskorp'],
 Vulkanland:['glutferkel','glutferkel','glutferkel','felsbrock','kieselkatz','glutling','zitterigel','magmolch','magmolch','maulwurz'],
 Sumpf:['teichkroet','teichkroet','schleimschneck','schleimschneck','rankennatter','glimmraupe','pilzknirps','blubbi','sumpflurch','sumpflurch','flossling'],
 'Blütenwiese':['honigwirr','honigwirr','minzhopp','wolkenschaf','glimmraupe','leafenn','zitterigel','florelle','florelle','eichhorni'],
 Bergland:['felsbrock','kieselkatz','mooskrabb','sturmfalke','wolkenschaf','zitterigel','felsbrock','felsbock','felsbock','maulwurz','sturmling'],
 See:['teichkroet','schleimschneck','blubbi','flockenrobbe','flossling','flossling','sumpflurch','pingeis'],
 'Höhle':['felsbrock','kieselkatz','mooskrabb','daemmerflaum','zitterigel','schleimschneck','daemmerflaum','maulwurz','kristallis','kristallis']
};
// New species share the existing biome pools; evolved forms remain gated by level.
for(const [area,ids] of Object.entries({"Wald":["knospling","kleeotter","zapfenzwerg","birkengeist","farnwiesel","seidenpunkt","glanzlibelle","bernsteinlaus","moorlampion","algenhund"],"Tannenwald":["knospling","orchidechse","beerenmops","windspatz","wolkendachs","segelmaki","hagelhirsch","polarmotte","eiskiesel"],"Südwald":["knospling","kleeotter","birkengeist","beerenmops","blattzikade","glanzlibelle","bernsteinlaus","moosmantis"],"Mooswald":["kleeotter","zapfenzwerg","orchidechse","birkengeist","farnwiesel","seidenpunkt","lackameise","tropfenspinne","bernsteinlaus"],"Blütenwiese":["zapfenzwerg","orchidechse","beerenmops","farnwiesel","seidenpunkt","lackameise","blattzikade","tropfenspinne","moosmantis","papierdrache","luftkrake"],"Vulkanland":["aschefloh","kohlenkrabbe","glutgeier","ofenmaus","fackelfant","voltmaus","spulenmolch","akkuwicht","sonnenphoenix"],"Glutsenke":["aschefloh","funkenmarder","kohlenkrabbe","sonnenskink","ofenmaus","fackelfant","granithamster","kieselschuppe","obsidianeule","marmormaul","wuestenrose","sonnenphoenix"],"Höhle":["aschefloh","funkenmarder","kohlenkrabbe","sonnenskink","glutgeier","ofenmaus","granithamster","sandgolem","marmormaul","stromhase","lampenfrosch","akkuwicht","magnetkrabb","schneemaus","frostluchs","hagelhirsch","polarmotte","reifpanda","sumpfknolle","moorlampion","korallich","algenhund","glowfarn","sternwelpe","kristallgreif","mondhorn","felswyvern"],"Wüste":["funkenmarder","sonnenskink","glutgeier","fackelfant","kieselschuppe","quarzkitz","sandgolem","obsidianeule","dornfossil","wuestenrose"],"Silberfluss":["tropfenkoala","quellpanda","schilfente","sumpfknolle","moorlampion","korallich","algenhund"],"See":["tropfenkoala","quellpanda","schilfente"],"Sumpf":["tropfenkoala","quellpanda","schilfente","sumpfknolle","korallich","glowfarn"],"Wiese":["lackameise","blattzikade","glanzlibelle","tropfenspinne","moosmantis","wolkendachs","papierdrache","segelmaki","luftkrake","voltmaus","lampenfrosch","akkuwicht"],"Bergland":["granithamster","kieselschuppe","quarzkitz","obsidianeule","dornfossil","windspatz","wolkendachs","papierdrache","segelmaki","luftkrake","spulenmolch","stromhase","lampenfrosch","magnetkrabb","sternwelpe","kristallgreif","mondhorn","felswyvern","donnerrabe"],"Ostweiden":["quarzkitz","sandgolem","marmormaul","dornfossil","windspatz","voltmaus","spulenmolch","stromhase","magnetkrabb","donnerrabe"],"Schneefeld":["schneemaus","frostluchs","polarmotte","reifpanda","eiskiesel","sternwelpe","mondhorn","polarwyrm"],"Frosthang":["schneemaus","frostluchs","hagelhirsch","reifpanda","eiskiesel","polarwyrm"]}))POOLS[area].push(...ids);
const MEGA_HABITATS={
 Natur:['Wald','Tannenwald','Südwald','Mooswald','Blütenwiese','Wiese','Sumpf'],
 Insekt:['Wald','Mooswald','Südwald','Blütenwiese','Wiese','Tannenwald'],
 Feuer:['Vulkanland','Glutsenke','Wüste','Höhle'],
 Stein:['Bergland','Wüste','Höhle','Glutsenke','Ostweiden'],
 Wasser:['Silberfluss','See','Sumpf','Wiese'],
 Eis:['Schneefeld','Frosthang','Tannenwald','Bergland'],
 Luft:['Bergland','Wiese','Ostweiden','Tannenwald','Blütenwiese'],
 Elektro:['Ostweiden','Bergland','Glutsenke','Wiese','Höhle']
};
for(const [id,sp] of Object.entries(MEGA)){
 if(sp.meteorOnly)continue;
 for(const area of MEGA_HABITATS[sp.type])POOLS[area].push(id);
 if(sp.fishOnly&&!REEF[id]){for(const area of ['default','Sumpf','Höhle'])FISH[area].push(id);}
}
const SPAWN_POOLS=Object.fromEntries(Object.entries(POOLS).map(([area,ids])=>[area,{
 byLevel:[],
 old:ids.filter(id=>!MEGA[id]&&!SPECIES[id].rare),
 rare:ids.filter(id=>!MEGA[id]&&SPECIES[id].rare),
 normal:ids.filter(id=>MEGA[id]&&!SPECIES[id].elite&&!SPECIES[id].legendary&&!SPECIES[id].fishOnly),
 elite:ids.filter(id=>SPECIES[id].elite),
 legendary:ids.filter(id=>SPECIES[id].legendary)
}]));
/* Weedmon-Nester: jeden Tag liegen in manchen 120er-Regionen Nester mit einer Gruppe derselben Art (Holo-Chance 4 % statt 1 %) */
const NEST_REGION=120;
function nestsIn(world,x0,y0,x1,y1,day){
 const out=[];
 for(let ry=Math.floor((y0-4)/NEST_REGION);ry<=Math.floor((y1+4)/NEST_REGION);ry++)for(let rx=Math.floor((x0-4)/NEST_REGION);rx<=Math.floor((x1+4)/NEST_REGION);rx++){
  if(world.hash(rx+day*13,ry,901)>=0.45)continue;
  const x=rx*NEST_REGION+12+Math.floor(world.hash(rx,ry+day*7,902)*(NEST_REGION-24)),y=ry*NEST_REGION+12+Math.floor(world.hash(rx+day*3,ry,903)*(NEST_REGION-24));
  if(x<x0-4||x>x1+4||y<y0-4||y>y1+4)continue;
  if(world.isCave(x,y)||world.cell(x,y).settlement||world.cell(x,y).object||!world.walk(x,y)||world.terrain(x,y)!==world.T.GRASS)continue;
  if(Math.abs(x-world.START.x)+Math.abs(y-world.START.y)<40)continue;
  const area=(world.isHomeLook||world.isHome)(x,y)?world.region(x,y):world.biome(x,y),pool=SPAWN_POOLS[area]||SPAWN_POOLS.default;
  const level=clamp(distLevel(Math.abs(x-world.START.x)+Math.abs(y-world.START.y)),2,MAX_LEVEL);
  const normal=pool.byLevel[level]||(pool.byLevel[level]=pool.normal.filter(id=>SPECIES[id].minLevel<=level));
  const choices=normal.length?normal:pool.old;if(!choices.length)continue;
  out.push({key:'n'+day+':'+rx+','+ry,x,y,species:choices[Math.floor(world.hash(rx,ry,904+day)*choices.length)],level,area});
 }
 return out;
}
const NEST_SPOTS=[[0,0],[2,0],[-2,1],[1,2],[-1,-2],[2,-2],[-2,-1],[0,3],[3,1]];
const WEATHER_MONS={Regen:['teichkroet','schleimschneck','blubbi','teichkroet','sumpflurch','flossling'],Gewitter:['zitterigel','funkenfalter','zitterigel','donnerigel','sturmling','sturmling']};
function wilds(world,x0,y0,x1,y1,options={}){
 const RAIN=WEATHER_MONS.Regen,STORM=WEATHER_MONS.Gewitter;
 const result=[], used=new Set();
 const push=(x,y,species,level,extra)=>{
  const key=extra?.key||x+','+y;
  if(x<x0||x>x1||y<y0||y>y1||used.has(x+','+y)||!world.walk(x,y)||world.terrain(x,y)!==world.T.GRASS)return;
  const c=world.cell(x,y);if(c.settlement||c.home)return;
  used.add(x+','+y);result.push({key,x,y,species,level,biome:c.biome||null,...extra});
 };
 if(options.boss)push(BOSS.x,BOSS.y,BOSS.species,BOSS.level,{key:BOSS.key,boss:true});
 for(const mon of fixed)push(mon.x,mon.y,mon.species,mon.level);
 if(options.day!==undefined)for(const n of nestsIn(world,x0,y0,x1,y1,options.day)){
  const count=5+Math.floor(world.hash(n.x,n.y,905)*4);
  for(let i=0;i<count;i++){const [dx,dy]=NEST_SPOTS[i];const evo=SPECIES[n.species].evolve;const sp=i===0&&evo&&n.level+3>=evo.level?evo.into:n.species;
   push(n.x+dx,n.y+dy,sp,n.level+(i===0?3:Math.floor(world.hash(n.x+i,n.y,906)*3)),{key:n.key+':'+i,nest:n.key,alpha:i===0,...(world.hash(n.x+i,n.y,907+(options.shinySeed||0))<0.04?{shiny:true}:{})});}
 }
 const gap=8;
 for(let by=Math.floor(y0/gap);by<=Math.floor(y1/gap);by++)for(let bx=Math.floor(x0/gap);bx<=Math.floor(x1/gap);bx++){
  if(world.hash(bx,by,71)<0.20)continue;
  const x=bx*gap+1+Math.floor(world.hash(bx,by,72)*6),y=by*gap+1+Math.floor(world.hash(bx,by,73)*6);
  const cave=world.isCave(x,y);
  const area=cave?'Höhle':(world.isHomeLook||world.isHome)(x,y)?world.region(x,y):world.biome(x,y),pool=SPAWN_POOLS[area]||SPAWN_POOLS.default;
  let ref={x,y};if(cave){const c=world.caveFromPoint(x,y);if(!c.entrance)continue;ref=c.entrance;}
  const distance=Math.abs(ref.x-world.START.x)+Math.abs(ref.y-world.START.y);
  const level=clamp(distLevel(distance)+Math.floor(world.hash(bx,by,75)*3)+(cave?3:0),2,MAX_LEVEL);
  const roll=world.hash(bx,by,83);
  // Legendary encounters are catchable; they never inherit the non-catchable boss flag.
  const legend=level>=42&&pool.legendary.length&&roll<.004;
  const elite=level>=24&&pool.elite.length&&roll<.055;
  const normal=pool.byLevel[level]||(pool.byLevel[level]=pool.normal.filter(id=>SPECIES[id].minLevel<=level));
  const choices=legend?pool.legendary:elite?pool.elite:level>=18&&pool.rare.length&&roll<.13?pool.rare:normal.length&&world.hash(bx,by,85)<.65?normal:pool.old;
  let species=choices[Math.floor(world.hash(bx,by,74)*choices.length)];
  if(!legend&&!elite){
   if(options.night&&!cave&&world.hash(bx,by,78)<0.4)species=NIGHT[Math.floor(world.hash(bx,by,79)*NIGHT.length)];
   else if(options.weather==='Regen'&&!cave&&world.hash(bx,by,80)<0.35)species=RAIN[Math.floor(world.hash(bx,by,81)*RAIN.length)];
   else if(options.weather==='Gewitter'&&!cave&&world.hash(bx,by,80)<0.4)species=STORM[Math.floor(world.hash(bx,by,81)*STORM.length)];
  }
  if(species==='donnerigel'&&level<12)species='zitterigel';
  const evo=SPECIES[species].evolve;
  if(evo&&!SPECIES[species].legendLine&&level>=evo.level&&world.hash(bx,by,76)<0.45)species=evo.into;
  const shiny=world.hash(bx,by,77+(options.shinySeed||0))<0.01;
  push(x,y,species,level,shiny?{shiny:true}:undefined);
 }
 return result;
}
/* Seltene Weedmons im raschelnden Gebüsch und Weedmons für Zufallsereignisse */
function areaWild(world,x,y,seed,rare){
 const area=(world.isHomeLook||world.isHome)(x,y)?world.region(x,y):world.biome(x,y),pool=SPAWN_POOLS[area]||SPAWN_POOLS.default;
 const d=Math.abs(x-world.START.x)+Math.abs(y-world.START.y),base=clamp(distLevel(d),2,MAX_LEVEL);
 const level=rare?clamp(base+4,5,MAX_LEVEL):base;
 const normal=pool.normal.filter(id=>SPECIES[id].minLevel<=level);
 const list=rare?(pool.rare.length?pool.rare:pool.elite.length?pool.elite:normal.length?normal:pool.old):(normal.length?normal:pool.old);
 return {species:list[Math.floor(seed*list.length)%list.length],level};
}
/* Level-Bereich der wilden Weedmons rund um einen Ort (gleiche Formel wie beim Spawnen, Umkreis r Felder) */
/* Level nach Entfernung zum Start: bis Level 70 wie bisher (24 Felder je Level),
   danach doppelt so schnell (12 Felder je Level) bis zum Höchstlevel. */
function distLevel(d){d=Math.max(0,d);return d<=1632?2+Math.floor(d/24):70+Math.floor((d-1632)/12);}
function wildLevelRange(world,x,y,r=40){const d=Math.abs(x-world.START.x)+Math.abs(y-world.START.y);return [clamp(distLevel(d-r),2,MAX_LEVEL),clamp(distLevel(d+r)+2,2,MAX_LEVEL)];}
// The atlas follows the stable catalogue order, independent of shop filtering.
function itemIcon(id){
 const i=COMBAT_STONE_IDS.indexOf(id);
 if(i<0)return ITEMS[id]?.icon||'';
 return '<span aria-hidden="true" style="display:inline-block;width:30px;height:30px;flex:none;vertical-align:middle;background:url(assets/fruits.webp?v=1) '+(i%6*20)+'% '+(Math.floor(i/6)*12.5)+'% / 600% 900% no-repeat"></span>';
}
const api={MOVE_EFFECTS,COMBO_NAMES,comboMove,comboPartner,extraMoves,clearBattleMods:m=>{if(m){delete m._atk;delete m._def;delete m._shield;}},itemIcon,COMBAT_STONES,COMBAT_STONE_IDS,stoneMove,hasCustomMoves,availableNaturalMoves,teachStone,learnNatural,MYTHICAL,PRESTIGE_LEVELS,PRESTIGE_TITLES,prestigeInfo,claimPrestige,recordPrestige,MASTERY_TIERS,AURAS,masteryInfo,recordMastery,auraUnlocked,auraFor,equipAura,MARKET_BADGES,marketNight,marketOffers,buyMarket,distLevel,evoStage,ITEM_MAX,setNick,monName,sellPrice,sellMon,FIELD,FIELD_LEVEL,fieldHelper,fieldClear,DAILY,dailyStatus,dailyClaim,HOME_LEVELS,SEEDS,DECOS,homeInfo,homeBuy,bedReady,homePlant,homeHarvest,homeFree,homeBedSpots,homeDecoBuy,homeDecoRemove,homeToggleResident,homeVisit,RIVAL_NAME,rivalDue,rivalTrainer,rivalBeaten,rivalLost,WEATHER_MONS,NIGHT_MONS:NIGHT,STAR_EGG_COST,spaceWild,starEgg,nestsIn,wildLevelRange,MAX_LEVEL,RUMOR_MAX,rumorOffer,rumorAccept,rumorDone,rumorsExpire,COSMETICS,ownsCosmetic,buyCosmetic,canDeleteMessage,deleteMessages,storyEnsure,storyId,SQ_MAX,sqOffer,sqAccept,questFor,questProgress,questClaim,readyQuests,mqEnsure,mqProgress,mqClaim,MQ_KINDS,BADGE_MAX,BADGE_MILESTONES,badgeCount,badgeTitle,badgeMilestone,areaWild,fixActive,makeLeader,toggleFav,findMon,boxSwap,boxDeposit,boxWithdraw,boxMove,boxRelease,NIGHT_STOCK,EGG_PRICE,EGG_STEPS,EGG_MAX,buyEgg,eggStep,photoJobs,photoFits,completePhotoJob,HERO_SKINS,heroSkin,skinAsset,equipSkin,buySkin,skinBadgeCount,skinUnlocked,LEGENDARY,ELITE,NATURES,FRIEND_TIERS,FRIEND_MAX,natureOf,friendTier,befriend,specialMove,BOUNTY_MAX,bountyOffers,acceptBounty,completeBounty,dropBounty,MOUNTS,FLY_BADGES,mountTypes,mountsOf,storyStep,roadTrainer,villain,fishFor,TRAINER_CLASSES,canUse,USABLE,HEALER_STOCK,isSpecies,achievements,unlockAchievements,CATCHABLE,TYPES,STATUS,NIGHT,learnset,newMoves,statusBeforeTurn,statusAfterTurn,arenaFor,addBadge,cleanName,message,flag,learnHealer,count,sum,STRONG,WEAK,POOLS,SPECIES,ORDER,STARTERS,WILD,ITEMS,QUESTS,BOSS,MAX_TEAM,REFILL,KEY,maxHP,threshold,creature,fresh,normalize,load,save,see,own,recruit,active,heal,gift,moves,effectiveness,strike,captureChance,gainXP,canEvolve,evolve,reward,buy,useItem,openChest,claimHouseLoot,visit,chestLoot,questInfo,acceptQuest,completeQuest,bossActive,wilds};
root.MWMonsters=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);




