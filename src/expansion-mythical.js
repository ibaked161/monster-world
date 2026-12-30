/* Original mythical Weedmons, exclusive to Nachtgrund. */
(function(root){
const species={
 "mx2559": {
  "name": "Floravestra",
  "type": "Natur",
  "hp": 42,
  "attack": 36,
  "defense": 28,
  "power": 44,
  "move": "Ewige Orchidee",
  "dex": "Ein uralter Sternenfuchs, dessen vier blühende Schweife selbst in finsterster Nacht leuchten.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 0,
  "mythical": true
 },
 "mx2560": {
  "name": "Solvanyx",
  "type": "Feuer",
  "hp": 38,
  "attack": 40,
  "defense": 26,
  "power": 46,
  "move": "Sonnenkranz",
  "dex": "Ein Feuerwesen aus flüssigem Gold. Seine Flügel tragen den Glanz einer untergehenden Sonne.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 1,
  "mythical": true
 },
 "mx2561": {
  "name": "Aqualyss",
  "type": "Wasser",
  "hp": 45,
  "attack": 35,
  "defense": 30,
  "power": 44,
  "move": "Perlenkosmos",
  "dex": "Der himmlische Rochen gleitet durch stille Strömungen und hinterlässt schimmernden Perlenstaub.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 2,
  "mythical": true
 },
 "mx2562": {
  "name": "Lunamyris",
  "type": "Insekt",
  "hp": 38,
  "attack": 37,
  "defense": 29,
  "power": 44,
  "move": "Mondspiegel",
  "dex": "Sechs kostbare Kristallflügel brechen das Mondlicht in tausend Farben.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 3,
  "mythical": true
 },
 "mx2563": {
  "name": "Obsidryx",
  "type": "Stein",
  "hp": 47,
  "attack": 37,
  "defense": 34,
  "power": 45,
  "move": "Obsidianorbit",
  "dex": "Schwebende, goldumrandete Kristallringe verbinden seinen obsidianfarbenen Körper.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 4,
  "mythical": true
 },
 "mx2564": {
  "name": "Caelunareth",
  "type": "Luft",
  "hp": 39,
  "attack": 39,
  "defense": 26,
  "power": 46,
  "move": "Himmelssegel",
  "dex": "Seine silbernen Schwingen tragen schimmernde Jadesteine aus den höchsten Wolken.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 5,
  "mythical": true
 },
 "mx2565": {
  "name": "Voltaerion",
  "type": "Elektro",
  "hp": 40,
  "attack": 41,
  "defense": 27,
  "power": 46,
  "move": "Kronenblitz",
  "dex": "Der schwarze Sternenpanther lenkt goldene Blitze durch seine leuchtenden Fellzeichnungen.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 6,
  "mythical": true
 },
 "mx2566": {
  "name": "Glacivenyx",
  "type": "Eis",
  "hp": 44,
  "attack": 37,
  "defense": 31,
  "power": 45,
  "move": "Polarkristall",
  "dex": "In seiner kristallenen Mähne spiegelt sich das Nordlicht der ältesten Frostlande.",
  "minLevel": 100,
  "atlas": 39,
  "tile": 7,
  "mythical": true
 }
};
// Stable family order. Six stages per row, from mx2567 to mx2716.
const families=[
 ["Feuer","Vulko Vulkaro Skorvarg Glutvaron Pyrovarg Ragnarvul","Kohlenbiss Aschenlauf Lavakralle Höllengeheul Magmahetze Weltenbrand","Im erkalteten Lavagestein spürt es das Herz eines Vulkans schlagen."],
 ["Wasser","Nerys Nerith Thalorys Riffalyr Abyssaron Ozeanthyr","Gischtschlag Riffzahn Brandungsspeer Meeressog Flutspirale Tiefenurteil","Wenn es die goldenen Flossen aufstellt, kehren selbst reißende Strömungen um."],
 ["Natur","Sylvi Geweihn Sylvaris Dornhiron Hainarch Yggdralon","Keimstoß Laubsprung Astlanze Kronenhieb Hainruf Weltengeweih","Die Jahresringe seines Geweihs erzählen die Geschichte eines versunkenen Waldes."],
 ["Elektro","Zirko Voltisk Skorvolt Fulgrion Zornstach Arkaskor","Knisterstich Blitzschere Stromdorn Zangenblitz Gewitterstich Himmelsrichter","Sein Gift lähmt mit der Ladung eines nahen Gewitters."],
 ["Eis","Rymu Rymar Nivazahn Firngrim Frostaryn Skadryon","Raureifbiss Firnsprung Schneepranke Eiszacken Polarhetze Nullpunktzahn","Seine Säbelzähne frieren den Atem der Beute mitten in der Luft ein."],
 ["Feuer","Solfi Helior Aschfalke Ignifal Aurafalk Solkaiser","Glutfeder Sonnenflug Brandfächer Flammensturz Helioskranz Sonnenfinsternis","Im Sturzflug wirft jede seiner Federn einen zweiten Schatten."],
 ["Stein","Gorun Drusko Amethrak Felsgor Geodrak Monolithan","Kiesfaust Drusenschlag Amethyststoß Kristallhammer Geodenbeben Gebirgsspalter","Der Klang seiner Fäuste lässt tief im Berg neue Kristalle wachsen."],
 ["Insekt","Rosaia Mantisyl Florakris Seidensense Orchilyra Vesperantis","Kelchhieb Duftklinge Rosenfinte Blütenschere Sicheltanz Orchideenurteil","Regungslos gleicht es einer Orchidee, bis seine gezähnten Klingen zuschnappen."],
 ["Elektro","Rumm Surrhorn Voltramm Orkandyr Thorgrim Donnarok","Wollfunke Hornblitz Wolkenhorn Ladungsstoß Donnerbock Sturmgericht","Zwischen seinen Hörnern hallt der Donner vergangener Nächte nach."],
 ["Wasser","Inki Lumink Tiefentak Noxmare Lunakrall Abyssokrak","Leuchttinte Sauggriff Tiefenarm Nachtstrudel Mondflut Krakenfinsternis","Seine Lichtpunkte locken ganze Fischschwärme in die mondlose Tiefe."],
 ["Natur","Bamu Bamboro Jadekämpfer Panzan Zenbambus Shenzaru","Bambushieb Jadefaust Blattsprung Tempelkralle Jadewirbel Smaragdgericht","Die hohlen Bambusstäbe auf seinem Rücken pfeifen im Takt seiner Schläge."],
 ["Stein","Rokki Rubihorn Erzramm Basaltrax Kraterhorn Caldarox","Erzstoß Rubinkeil Felshorn Kratersturm Magmaaxt Erdspalter","Sein glühendes Axtblatt schneidet breite Pfade durch schwarzen Basalt."],
 ["Luft","Aeri Aerigryph Windgreif Zephralis Wolkenfürst Caeloryx","Federstoß Böenflug Wolkenzahn Sturmfeder Himmelspranke Zenitklinge","Ein einziger Flügelschlag kann ein Segelschiff aus der Flaute heben."],
 ["Eis","Tundu Tundron Firnmor Kryomut Gletschertan Boreomont","Firntritt Tundraruf Eisramme Polarbeben Epochenfrost Eiszeitsturz","In seinen gebogenen Stoßzähnen sind Luftblasen der ersten Eiszeit eingeschlossen."],
 ["Insekt","Khepi Skarun Goldscar Elytrax Runenkäfer Kheprion","Hornschnitt Goldschere Flügelstoß Sonnenschild Panzerlanze Skarabäusnova","Seine Flügel zerlegen Mondlicht in scharfe, irisierende Strahlen."],
 ["Stein","Nagi Vionyx Astranaga Nachtkobra Orbyss Kosmophis","Sternenbiss Onyxgriff Schattenzahn Orbitfessel Sternensog Galaxienbruch","Die goldene Scheibe auf seiner Haube zieht kleine Meteoriten in eine Umlaufbahn."],
 ["Wasser","Atoli Riffaro Korallodon Quellpanzer Tempelatoll Pelagora","Riffstoß Korallenschild Quellflut Inselschlag Tempelwelle Meeresreich","Auf seinem Panzer entspringen Süßwasserquellen mitten im salzigen Meer."],
 ["Elektro","Raiko Blitzschweif Fulvix Goldkitsune Tenryka Inarion","Schweiffunke Voltfinte Blitzfächer Geisterstrom Goldgewitter Neunschweifblitz","Jeder Schweif kann einen Blitz aus einer anderen Wolke herabrufen."],
 ["Feuer","Rexel Cindrox Glutkiefer Lavaryx Calderax Eruptyrann","Aschezahn Kraterbiss Glutbrüller Lavasalve Vulkanstampf Ureruption","Wenn es brüllt, steigt eine Säule aus schwarzer Asche über seinem Rücken auf."],
 ["Natur","Wurzi Astwacht Moosriese Herzstamm Kronenhort Arborath","Wurzelgriff Rindenschlag Holzfaust Herzranke Waldgericht Lebensstrom","Wo seine Wurzeln den Boden berühren, keimen selbst jahrhundertealte Samen."],
 ["Luft","Koru Corvyn Nachtfeder Sichelrab Nyktaros Umbrachor","Windklaue Nachtflug Sichelfeder Schattensturz Mondklinge Dämmergericht","Seine lautlosen Schwingen schneiden silberne Halbmonde in den Nebel."],
 ["Eis","Isku Firntatz Kryobar Eisbrecher Arkturion Ursagard","Schneehieb Kristallpranke Firnhammer Eisscholle Gletscherfaust Polarkollaps","Seine gläsernen Klauen wachsen mit jedem Winter um eine neue Schicht."],
 ["Insekt","Gliedix Kupferzang Klingenwurm Sichelwyrm Bernsteindrak Myriarch","Kupferstich Bernsteinbiss Klingenschwarm Sichelflug Klingenregen Tausendschnitt","Die Bewegung seiner vielen Klingen klingt wie Schwerter auf einem Amboss."],
 ["Elektro","Leoz Blitzmähne Fulgaro Sturmleon Auravolt Regnathor","Mähnenfunke Ladungspranke Löwenblitz Gewitterbrüllen Königsdonner Throngewitter","Die Spitzen seiner Mähne weisen schon Stunden vorher zum nächsten Gewitter."],
 ["Feuer","Dravik Rußdrak Glutvael Infernyr Eklipsar Malachar","Rußbiss Flammenflug Eklipsenklaue Schattenbrand Höllensturm Sonnenuntergang","Seine Flügel verdunkeln den Himmel, während die Luft unter ihnen zu brennen beginnt."]
];
const levels=[100,115,135,160,190,225];
const profiles=[
 [39,39,26],[43,35,30],[41,37,29],[38,40,26],[44,34,32]
];
families.forEach(([type,names,skills,lore],i)=>{
 const forms=names.split(' '),moves=skills.split(' ');
 const [hp,attack,defense]=profiles[i%profiles.length];
 levels.forEach((level,j)=>{
  const tile=i*6+j,num=2567+tile;
  species['mx'+num]={
   name:forms[j],type,hp:hp+j*3,attack:attack+j*2,defense:defense+j*2,
   move:moves[j],power:43+j*2+(i%3),minLevel:level,mythical:true,
   dex:lore+' · Form '+(j+1)+'/6 · '+moves[j],
   atlas:40+Math.floor(tile/100),tile:tile%100,
   ...(j?{from:'mx'+(num-1)}:{}),
   ...(j<5?{evolve:{into:'mx'+(num+1),level:levels[j+1]}}:{})
  };
 });
});
root.MWMythicalSpecies=species;if(typeof module!=='undefined')module.exports=species;
})(typeof window!=='undefined'?window:globalThis);
