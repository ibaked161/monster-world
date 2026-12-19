#!/usr/bin/env python3
"""Deterministic original pixel-creature generator. Run from repository root with Pillow."""
from PIL import Image, ImageDraw
import random, json, colorsys, hashlib, subprocess
from pathlib import Path

# Every family is assembled from an original silhouette, element-specific decoration,
# three-tone palette, distinct markings, and (where applicable) expanding armour.
# Coordinates are authored in a 64-unit grid, rasterized into 48 logical pixels.
TYPES={
'Natur':('Wurzelbrecher',['Jade','Dschungel','Mangroven','Bambus','Mistel','Walnuss','Rosenholz','Myzel','Lotus','Zypressen','Kürbis','Smaragd'],
         ['fox','stag','mushroom','turtle','serpent','rabbit','mantis','golem','cat','owl','boar','flower'],[(94,157,72),(32,154,112),(185,124,80),(139,174,48)],'Blätter'),
'Feuer':('Glutlanze',['Vulkan','Sonnenbrand','Lavakern','Schlacke','Schornstein','Zinnober','Fackel','Feueropal','Brandung','Schmelz','Lohen','Phönix'],
         ['dragon','fox','scorpion','ram','cat','bird','boar','golem','serpent','bat','beetle','hound'],[(221,79,43),(240,137,45),(169,48,74),(237,104,72)],'Glut'),
'Wasser':('Strömungshieb',['Lagunen','Perlmutt','Tiefsee','Korallen','Gischt','Seidenflut','Abyss','Saphir','Kelchsee','Gezeiten','Nautilus','Küsten'],
          ['shark','octopus','turtle','seahorse','jelly','crab','fish','serpent','frog','axolotl','dragon','ray'],[(34,148,192),(43,184,179),(78,111,205),(123,81,173)],'Wasserblasen'),
'Insekt':('Chitinklinge',['Libellen','Bernsteinsand','Mondseide','Samt','Flügelglas','Pollen','Schiller','Dornkäfer','Chitin','Papillon','Smaragdstaub','Nektar'],
          ['beetle','mantis','moth','spider','scorpion','bee','snail','centipede','crab','dragonfly','flower','larva'],[(185,139,47),(80,166,108),(184,73,125),(113,96,184)],'Chitin'),
'Stein':('Geodenramme',['Onyx','Amethyst','Jaspis','Obsidian','Kupfer','Granitkern','Dolomit','Marmor','Malachit','Quarz','Basalt','Eisenstein'],
         ['golem','ram','turtle','stag','scorpion','boar','dragon','crab','beetle','automaton','cat','owl'],[(132,127,144),(172,118,69),(90,157,139),(134,88,174)],'Kristalle'),
'Luft':('Himmelschnitt',['Cirrus','Föhn','Orkan','Nordwind','Zephyr','Himmelssegel','Aurora','Dämmer','Stratos','Taifun','Nebel','Federlicht'],
        ['bird','bat','ray','owl','dragon','ghost','moth','stag','jelly','fox','griffin','serpent'],[(128,174,208),(173,138,209),(108,176,154),(211,180,113)],'Windwirbel'),
'Elektro':('Plasmabiss',['Ion','Tesla','Plasma','Volt','Induktion','Neon','Kobalt','Funk','Magnet','Impuls','Elektrum','Stromkern'],
           ['automaton','hound','beetle','dragon','cat','scorpion','jelly','ram','axolotl','bee','fox','centipede'],[(224,186,48),(70,190,202),(165,101,236),(229,126,37)],'Lichtfunken'),
'Eis':('Firnklinge',['Firn','Eiskristall','Sternfrost','Packeis','Polarlicht','Schneekamm','Silberreif','Nordstern','Permafrost','Glasfrost','Hagel','Winterquarz'],
       ['bear','stag','fox','dragon','ram','owl','shark','cat','ghost','turtle','serpent','griffin'],[(99,177,220),(145,215,223),(126,140,214),(174,190,215)],'Eissplitter'),
}
NOUN={'fox':'fenn','stag':'hirsch','mushroom':'fungus','turtle':'schild','serpent':'naga','rabbit':'hopp','mantis':'sichel','golem':'golem','cat':'luchs','owl':'kauz','boar':'keiler','flower':'kelch','dragon':'drakon','scorpion':'skor','ram':'widder','bird':'falke','bat':'flatter','beetle':'panzer','hound':'wolf','shark':'hai','octopus':'krake','seahorse':'hippo','jelly':'medusa','crab':'krabb','fish':'fisch','frog':'quak','axolotl':'axo','ray':'rochen','moth':'motte','spider':'weber','bee':'summ','snail':'schneck','centipede':'läufer','dragonfly':'libell','larva':'raupe','automaton':'mech','ghost':'spuk','griffin':'greif','bear':'bär'}
TRAIT={'fox':'sein buschiger Schweif','stag':'sein Geweih','mushroom':'sein riesiger Pilzhut','turtle':'sein gepanzerter Rücken','serpent':'sein geschwungener Leib','rabbit':'seine langen Ohren','mantis':'seine sichelförmigen Arme','golem':'seine massigen Fäuste','cat':'seine leisen Pfoten','owl':'seine großen Augen','boar':'seine Hauer','flower':'seine offene Blütenkrone','dragon':'seine breiten Flügel','scorpion':'sein beweglicher Stachel','ram':'seine gewundenen Hörner','bird':'sein Federkamm','bat':'seine Flughäute','beetle':'sein glänzender Panzer','hound':'seine spitzen Ohren','shark':'seine Rückenflosse','octopus':'seine vielen Arme','seahorse':'sein eingerollter Schweif','jelly':'seine schwebenden Tentakel','crab':'seine mächtigen Scheren','fish':'seine Schwanzflosse','frog':'seine kräftigen Sprungbeine','axolotl':'seine verzweigten Kiemen','ray':'seine breiten Flossen','moth':'seine gemusterten Flügel','spider':'seine acht Beine','bee':'seine Flügel und der Stachel','snail':'sein Spiralhaus','centipede':'seine vielen Glieder','dragonfly':'seine schmalen Flügel','larva':'sein segmentierter Körper','automaton':'seine leuchtende Brustplatte','ghost':'seine geisterhafte Gestalt','griffin':'sein Schnabel und die Schwingen','bear':'seine gewaltigen Tatzen'}
HAB={'Natur':'Wäldern und Blütenwiesen','Feuer':'vulkanischen Schluchten','Wasser':'Seen und Flusslandschaften','Insekt':'Wäldern und Wiesen','Stein':'Bergen und Höhlen','Luft':'weiten Ebenen und Bergland','Elektro':'Gewitterebenen und Gebirgen','Eis':'Schneefeldern und kalten Höhen'}
def mix(c,k):
    return tuple(max(0,min(255,round(x*k))) for x in c)
def shift(c,delta):
    h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in c))
    return tuple(round(x*255) for x in colorsys.hsv_to_rgb((h+delta)%1,min(1,s*1.05),v))
def art(kind,typ,theme,seed,stage,rarity):
    r=random.Random(seed); a=Image.new('RGBA',(48,48)); d=ImageDraw.Draw(a)
    base=shift(TYPES[typ][3][theme%4],(theme//4-1)*.025)
    shadow=mix(base,.56); mid=mix(base,.81); hi=tuple(min(255,round(x*.69+90)) for x in base)
    outline=(24,26,43); accent={'Natur':(234,221,92),'Feuer':(255,217,103),'Wasser':(146,239,235),'Insekt':(255,204,120),'Stein':(221,173,244),'Luft':(252,237,192),'Elektro':(130,250,255),'Eis':(225,252,255)}[typ]
    if rarity=='legendary': accent=(255,218,108)
    darkaccent=mix(accent,.56)
    def pt(x,y):return round(x*.75),round(y*.75)
    def box(b):return (*pt(b[0],b[1]),*pt(b[2],b[3]))
    def ell(b,c,edge=outline):d.ellipse(box(b),fill=c,outline=edge,width=1)
    def poly(p,c,edge=outline):
        p=[pt(*z) for z in p];d.polygon(p,fill=c)
        if edge:d.line(p+[p[0]],fill=edge,width=1)
    def line(p,c,w=1):d.line([pt(*z) for z in p],fill=c,width=w)
    def limb(p,c=mid,w=6):
        line(p,outline,max(2,round(w*.75)+2));line(p,c,max(1,round(w*.75)))
    def facet(b,c=base):
        ell(b,c); x,y,X,Y=b
        ell((x+3,y+3,x+(X-x)*.64,y+(Y-y)*.57),hi,None)
        line([(x+3,Y-5),((x+X)/2,Y-2),(X-4,Y-5)],shadow,1)
    def eye(x,y,angry=False):
        ell((x-3,y-3,x+4,y+4),outline,None)
        ell((x-2,y-2,x+2,y+2),accent,None);ell((x,y-1,x+2,y+2),outline,None)
        d.point(pt(x-1,y-2),fill=(255,255,255))
        if angry:line([(x-4,y-4),(x+3,y-2)],outline,1)
    def jewel(x,y,w=4,h=5):
        poly([(x,y-h),(x+w,y),(x,y+h),(x-w,y)],darkaccent)
        poly([(x,y-h+1),(x+w-1,y),(x,y+1),(x-w+1,y)],accent,None)
        d.point(pt(x,y-h+2),fill=(255,255,255))
    def wing(x,y,side=1,bird=False):
        q=lambda dx,dy:(x+side*dx,y+dy)
        if bird:
            poly([q(0,8),q(6,-6),q(14,-15),q(20,-12),q(16,-2),q(22,-6),q(15,9),q(8,15)],mid)
            for k in range(3):line([q(4+k*3,2),q(14+k*2,-8+k*3)],hi,1)
        else:
            poly([q(0,9),q(5,-9),q(19,-17),q(16,-2),q(22,4),q(13,5),q(12,13),q(7,8)],shadow)
            poly([q(3,5),q(7,-7),q(17,-14),q(13,-1),q(18,3),q(10,6)],base,None)
            line([q(5,6),q(7,-7),q(18,-15)],hi,1)
    def horn(x,y,side=1,size=9):
        poly([(x-3,y+3),(x+side*size,y-size),(x+side*(size-2),y+1),(x+3,y+5)],accent)
    def spikes(x,y,count=4,step=6):
        for i in range(count):
            u=x+i*step
            poly([(u-3,y+4),(u,y-r.randint(4,9)),(u+4,y+4)],accent if i%2 else darkaccent)
    def shell(b):
        facet(b)
        x,y,X,Y=b; cx=(x+X)/2;cy=(y+Y)/2
        for dx,dy in [(-8,-5),(6,-6),(-1,5)]:
            jewel(cx+dx,cy+dy,4,5)
    # Advanced silhouettes gain visibly larger back ornaments and elemental armour.
    if stage==2:
        if kind in ['fox','hound','cat','stag','ram','boar','bear','rabbit','golem','automaton','turtle']:
            wing(23,31,-1,typ in ['Natur','Luft']);wing(43,31,1,typ in ['Natur','Luft'])
        elif kind in ['crab','scorpion','spider','beetle','mantis','larva','centipede','snail']:
            spikes(19,23,5,7)
    elif stage==1:
        poly([(36,35),(39,18),(43,12),(50,20),(54,33),(46,42)],shadow)
        jewel(46,23,5,7)
    mammal=kind in ['fox','cat','hound','bear','rabbit','stag','boar','ram','griffin']
    if mammal or kind=='dragon':
        # Rear and front legs, expressive head, elongated body and silhouette-specific gear.
        if kind in ['griffin','dragon']:wing(36,28,1,kind=='griffin');wing(25,27,-1,kind=='griffin')
        if kind in ['fox','cat','hound','dragon','griffin']:
            tail=[(44,40),(54,32),(55,20),(50,14)] if kind!='fox' else [(42,42),(54,37),(59,24),(52,21),(47,32)]
            limb(tail,mid,9 if kind=='fox' else 6); limb(tail[-2:],accent,5)
        if kind=='rabbit':facet((43,37,56,48))
        if kind in ['ram','boar','bear']:facet((45,36,55,43))
        for x,y in [(27,46),(44,46),(23,49),(39,50)]:
            limb([(x,y-8),(x+1,y+5),(x-3,y+6)],shadow if y==46 else mid,7)
            line([(x-5,y+5),(x+3,y+5)],hi)
        body=(22,26,51,48) if kind!='bear' else (20,24,52,49)
        facet(body)
        for k in range(2+stage):jewel(37+k*3,35+(k%2)*6,2,3)
        if kind in ['fox','cat','hound','rabbit','bear','stag','boar']:
            if kind=='rabbit':
                poly([(13,29),(9,9),(16,7),(23,26)],base);poly([(23,26),(24,6),(31,9),(30,28)],base)
                line([(13,13),(17,24)],accent,2);line([(27,12),(27,24)],accent,2)
            elif kind in ['bear','boar']:ell((8,19,19,32),mid);ell((25,18,37,30),mid)
            else:
                poly([(9,30),(10,15),(21,24),(23,31)],base);poly([(24,29),(32,14),(37,31)],mid)
                poly([(12,26),(13,19),(19,26)],accent,None);poly([(28,26),(32,20),(34,28)],accent,None)
        if kind=='stag':
            for x,side in [(14,-1),(30,1)]:
                limb([(x,25),(x+side*3,14),(x+side*7,8)],accent,3)
                limb([(x+side*3,15),(x+side*9,13)],accent,2)
        if kind=='ram':
            ell((6,16,24,34),shadow);ell((9,18,21,30),accent);ell((12,21,19,27),mid)
            ell((26,16,41,31),accent);ell((30,19,38,27),mid)
        if kind in ['dragon','griffin']:horn(17,26,-1,8);horn(31,26,1,8)
        facet((10,26,38,45))
        ell((6,35,23,48),hi);ell((8,40,15,44),outline,None)
        eye(19,34,stage>0 or rarity!='normal');eye(31,33,stage>0)
        if kind=='boar':horn(8,43,-1,5);horn(19,44,1,5)
        if kind=='griffin':poly([(8,37),(2,40),(12,44),(18,39)],accent)
        if kind=='dragon':spikes(35,24,3,6)
    elif kind in ['bird','owl','bat','moth','dragonfly','bee']:
        bird=kind in ['bird','owl']; moth=kind in ['moth','dragonfly','bee']
        wing(26,30,-1,bird);wing(37,30,1,bird)
        if moth:
            wing(26,40,-1,False);wing(37,40,1,False)
            for x in [13,49]:jewel(x,34,5,7)
        poly([(26,42),(21,57),(32,53),(41,57),(37,41)],mid)
        facet((21,22,44,49));facet((18,15,45,34))
        if kind in ['bat','owl']:horn(21,19,-1,6);horn(41,19,1,6)
        if moth:
            limb([(24,20),(17,9),(13,10)],accent,2);limb([(38,20),(45,9),(49,10)],accent,2)
        eye(25,25,stage>0);eye(37,25,stage>0)
        if bird:poly([(28,30),(34,29),(31,38)],accent)
        else:line([(29,32),(34,32)],outline)
        for x in [25,37]:limb([(x,46),(x,53),(x-3,54)],darkaccent,3)
    elif kind in ['fish','shark','ray','seahorse','serpent']:
        if kind=='seahorse':
            limb([(37,39),(48,47),(45,55),(36,55),(34,48),(39,46)],base,9)
            facet((21,24,43,48));poly([(41,26),(52,32),(43,44)],accent)
            facet((15,13,39,34));ell((7,23,25,32),hi);eye(25,23)
        elif kind=='serpent':
            limb([(48,50),(56,42),(47,33),(28,39),(20,49),(11,43)],mid,13)
            limb([(48,50),(56,42),(47,33),(28,39),(20,49),(11,43)],hi,5)
            facet((12,19,35,42));horn(15,21,-1,6);horn(30,21,1,6)
            eye(20,29,True);eye(30,29,True);line([(18,37),(27,37)],outline)
        else:
            poly([(44,30),(59,17),(55,35),(60,48),(44,42)],mid)
            if kind=='ray':
                poly([(36,18),(56,14),(52,34),(58,48),(34,45),(10,51),(14,32),(5,18)],base)
                limb([(39,43),(53,53),(57,58)],darkaccent,3)
            else:
                poly([(27,30),(35,11),(45,29)],accent if kind=='shark' else mid)
                poly([(23,42),(36,54),(42,41)],mid)
            facet((9,22,48,45));eye(18,31,kind=='shark')
            line([(9,39),(19,39),(22,37)],outline)
            for x in [25,30,35]:line([(x,29),(x-2,34),(x,38)],shadow)
    elif kind in ['crab','scorpion','spider','mantis','beetle','centipede','larva','snail']:
        if kind in ['centipede','larva']:
            for i in reversed(range(6)):
                x=13+i*7;y=37+(i%2)*3
                limb([(x,y+7),(x-2,y+13)],shadow,3)
                facet((x-6,y-8,x+9,y+9))
                if i: jewel(x,y-3,2,3)
            facet((7,21,27,42));eye(14,29);eye(23,29);limb([(15,23),(9,15)],accent,2);limb([(22,23),(29,15)],accent,2)
        elif kind=='snail':
            facet((13,36,53,52));shell((24,13,52,43));facet((8,27,27,47))
            for x in [13,22]:limb([(x,30),(x-2,18)],mid,3);eye(x-2,18)
        else:
            for i in range(4 if kind=='spider' else 3):
                y=32+i*5
                limb([(24,y),(12-i*2,y+2),(6+i,y+9)],shadow,4)
                limb([(41,y),(51+i*2,y+1),(57-i,y+8)],shadow,4)
            if kind=='scorpion':
                limb([(39,42),(52,32),(51,19),(40,12),(33,16)],mid,8);horn(33,16,-1,7)
            if kind in ['crab','scorpion','mantis']:
                for x,side in [(13,-1),(51,1)]:
                    limb([(32+side*10,37),(x,30),(x,22)],mid,6)
                    poly([(x-6,29),(x-8,17),(x-1,12),(x,20),(x+5,13),(x+8,20),(x+5,29)],base)
            shell((18,24,48,48))
            facet((20,18,45,35))
            if kind=='beetle':horn(32,20,1,11);line([(31,35),(32,46)],outline)
            if kind in ['mantis','spider']:limb([(25,20),(18,12)],accent,2);limb([(39,20),(46,12)],accent,2)
            eye(26,27,stage>0);eye(39,27,stage>0)
    elif kind in ['octopus','jelly','ghost','flower','mushroom','frog','axolotl']:
        if kind in ['octopus','jelly','ghost']:
            for i in range(5):
                x=17+i*7; limb([(x,37),(x+(-1)**i*5,47),(x+(-1)**i*3,54)],mid if i%2 else base,5)
                jewel(x+(-1)**i*3,53,2,3)
            facet((12,15,52,42))
            if kind=='ghost':poly([(14,28),(8,17),(19,19),(24,9),(33,15),(43,8),(50,23)],base)
            if kind=='jelly':line([(16,34),(30,39),(46,35)],accent,2)
            eye(24,28);eye(41,28,stage>0);line([(29,34),(36,35)],outline)
        elif kind in ['flower','mushroom']:
            for x in [18,43]:limb([(32,42),(x,46),(x-3,53)],mid,7)
            facet((20,26,46,52))
            if kind=='flower':
                for i in range(8):
                    import math
                    x=32+15*math.cos(i*math.pi/4);y=25+13*math.sin(i*math.pi/4)
                    ell((x-8,y-7,x+8,y+7),accent)
                facet((21,14,43,36))
            else:
                poly([(7,31),(10,18),(22,10),(40,10),(53,18),(57,32),(41,36),(21,36)],base)
                for x,y in [(17,24),(31,16),(44,23)]:ell((x-4,y-3,x+4,y+3),accent,None)
                eye(26,39);eye(39,39)
            if kind=='flower':eye(26,24);eye(38,24)
        else:
            for x,side in [(16,-1),(48,1)]:
                facet((x-8,37,x+8,51));poly([(x-8,48),(x+7,49),(x+9,55),(x-9,55)],mid)
            facet((17,23,48,49));facet((10,17,53,38))
            if kind=='axolotl':
                for side in [-1,1]:
                    for i in range(3):poly([(32+side*16,22+i*5),(32+side*(23+i%2*4),15+i*8),(32+side*18,27+i*5)],accent)
            eye(22,24);eye(42,24);line([(23,32),(33,35),(42,32)],outline)
    else: # golem, automaton, turtle
        if kind=='turtle':
            for x,y in [(15,38),(46,39),(19,49),(43,49)]:facet((x-6,y-3,x+7,y+6))
            shell((18,17,54,46));facet((6,29,26,45));eye(14,35);eye(23,35)
        else:
            for x in [21,42]:
                poly([(x-6,40),(x+6,40),(x+9,55),(x-9,55)],shadow)
                line([(x-7,50),(x+7,50)],hi)
            for x in [13,51]:
                poly([(x-6,25),(x+4,23),(x+8,44),(x-7,47)],mid)
                jewel(x,36,4,6)
            poly([(18,20),(32,15),(46,20),(49,41),(32,49),(15,41)],base)
            jewel(32,33,8,11)
            poly([(20,11),(32,6),(44,11),(45,25),(20,25)],mid)
            eye(26,17,True);eye(38,17,True)
            if kind=='automaton':limb([(32,8),(32,4)],accent,2)
            else:spikes(21,14,3,10)
    # Element-specific distinct decorations, attached to contours; stages increase detail.
    if typ=='Natur':
        for x,y in [(34,15),(43,23)] if stage else [(39,17)]:
            poly([(x,y+7),(x-7,y+1),(x-4,y-6),(x+4,y-3),(x+2,y+2)],base)
            line([(x-3,y-3),(x,y+5)],accent)
    elif typ=='Feuer':
        x=44+(theme%3)*3;y=23
        poly([(x-6,y+5),(x-8,y-2),(x-5,y-10),(x-2,y-5),(x+3,y-13),(x+7,y-4),(x+6,y+5)],(217,68,34))
        poly([(x-3,y+3),(x-3,y-3),(x+1,y-7),(x+4,y+2)],accent,None)
    elif typ in ['Stein','Eis']:
        for j in range(2+stage):
            x=34+j*5;y=21+(j%2)*5
            poly([(x-4,y+5),(x-3,y-4),(x+1,y-9),(x+5,y-3),(x+4,y+5)],accent)
            line([(x+1,y-7),(x+1,y+3)],hi)
    elif typ=='Elektro':
        x=47;y=16
        poly([(x-5,y-5),(x+4,y-5),(x-1,y+3),(x+7,y+3),(x-6,y+16),(x-2,y+6),(x-8,y+6)],accent)
    elif typ=='Insekt':
        for x,y in [(39,23),(43,31),(35,36)]:ell((x-2,y-2,x+2,y+2),accent)
    elif typ=='Wasser':
        for x,y in [(46,15),(54,24)]:ell((x-3,y-3,x+3,y+3),darkaccent);ell((x-2,y-2,x,y),hi,None)
    elif typ=='Luft':
        for x,y in [(44,17),(50,24)]:line([(x-7,y),(x+5,y),(x+7,y-3)],accent,2)
    # Variant-specific body pattern, not detached background particles.
    for i in range(2+theme%3):
        x=32+r.randint(-8,9);y=39+r.randint(-5,5)
        if a.getpixel(pt(x,y))[3]:jewel(x,y,2+(theme%2),2)
    if stage==2:
        # Broad shoulder armour and a faceted core, without concealing the face.
        for x,y in [(38,37),(47,42)]:
            if a.getpixel(pt(x,y))[3]:
                poly([(x-5,y-3),(x+1,y-7),(x+6,y-2),(x+5,y+5),(x-3,y+6)],shadow)
                jewel(x,y,4,5)
    if stage or rarity!='normal':
        for x,y in [(17,45),(46,42)][:1+(stage>1 or rarity=='legendary')]:
            if a.getpixel(pt(x,y))[3]:jewel(x,y,4,5)
    if rarity=='legendary':
        # Crown and ornate crest distinguish the twenty apex creatures.
        poly([(23,17),(18,7),(27,10),(32,3),(37,10),(46,7),(41,17)],accent)
        jewel(32,13,3,4)
    elif stage==2:
        horn(25,15,-1,7);horn(39,15,1,7)
    # Fit all silhouettes to their sprite cell without clipping.
    bb=a.getbbox(); a=a.crop(bb); a.thumbnail((43,43),Image.Resampling.NEAREST)
    out=Image.new('RGBA',(48,48));out.alpha_composite(a,((48-a.width)//2,(48-a.height)//2))
    return out.resize((96,96),Image.Resampling.NEAREST)

def generate():
    # Earlier IDs and names must never change. Resolve collisions deterministically.
    old=set(json.loads(subprocess.check_output(['node','-e',"const M=require('./src/monsters'); console.log(JSON.stringify(M.ORDER.filter(id=>!(/^mx\\d+$/.test(id)&&Number(id.slice(2))>=1827)).map(id=>M.SPECIES[id].name)))"]).decode()))
    # Include any old expansion IDs above pattern's lower edge (1827 is the first new ID).
    old.update(json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./src/expansion-2000.js')&&Object.values(require('./src/expansion-2000.js')).map(s=>s.name)))"]).decode()))
    catalog={}; sheets=[Image.new('RGBA',(960,960)) for _ in range(5)]; serial=0
    def add(typ, theme, kind, stage, rarity, stem, familyseed, level, nextlevel=None, prev=None):
        nonlocal serial
        id=f'mx{1827+serial:04d}'; nome=stem
        if nome in old:
            # Distinct naming for collisions with earlier catalog entries.
            for pref in ['Astra','Eldra','Runa','Nyra','Vela','Zora','Arc']:
                if pref+nome not in old: nome=pref+nome;break
            else:nome=nome+'-'+str(1827+serial)
        old.add(nome)
        r=random.Random(familyseed+stage*997)
        hp=r.randint(5,10)+stage*4; attack=r.randint(5,9)+stage*4; defense=r.randint(3,7)+stage*3;power=r.randint(12,16)+stage*5
        if rarity=='elite': hp+=7;attack+=6;defense+=5;power+=7
        if rarity=='legendary':hp+=13;attack+=10;defense+=9;power+=15
        move=TYPES[typ][0]
        if stage: move=['','Runen'+move,'Titanen'+move][stage]
        elif rarity=='legendary':move='Astral'+move
        elif rarity=='elite':move='Meister'+move
        trait=TRAIT[kind]; effect=TYPES[typ][4]
        mode=['verrät seine elementare Kraft','leuchtet, wenn Gefahr naht','reagiert auf die Nähe anderer Weedmons','verändert bei einem Kampf seine Farbe','ist besonders gut gegen sein Element gewappnet'][theme%5]
        desc=f'Heimisch in {HAB[typ]}. Typisches Merkmal: {trait}. '
        desc+= [f'Es sammelt {effect} auf seinen Wanderungen.',f'Bei der Entwicklung haben sich {effect} um seinen Körper gelegt.',f'Seine voll entfaltete Kraft lässt {effect} um es tanzen.'][stage]
        if rarity=='elite':desc+= ' Dieses territoriale Elite-Weedmon verteidigt sein Revier.'
        if rarity=='legendary':desc+= ' Eine alte Legende erzählt von seiner außergewöhnlichen Elementarkraft.'
        sp=dict(name=nome,type=typ,hp=hp,attack=attack,defense=defense,power=power,move=move,minLevel=level,dex=desc,atlas=28+serial//100,tile=serial%100)
        if prev:sp['from']=prev
        if nextlevel:sp['evolve']={'into':f'mx{1828+serial:04d}','level':nextlevel}
        if rarity!='normal':sp[rarity]=True
        catalog[id]=sp
        override=Path('assets/monster-overrides') / (id+'.png')
        if override.exists():
            with Image.open(override) as source:
                sprite=source.convert('RGBA')
            assert sprite.size==(96,96), f'Invalid override dimensions: {id}'
        else:
            sprite=art(kind,typ,theme,familyseed,stage,rarity)
        sheets[serial//100].alpha_composite(sprite,((serial%100)%10*96,(serial%100)//10*96))
        serial+=1
        return id
    for ti,(typ,(_,themes,kinds,_,_)) in enumerate(TYPES.items()):
        total=63 if ti<4 else 62
        families=7 if ti<2 else 6
        legends=3 if ti<4 else 2
        for j in range(families):
            kind=kinds[j];theme=(j+ti*2)%12;stem=themes[theme]+NOUN[kind]
            seed=100000+ti*10000+j*101
            lv=2+(j%4)*2; second=12+j*2; third=30+j*2
            p=add(typ,theme,kind,0,'normal',stem+'ling',seed,lv,second)
            p=add(typ,theme,kind,1,'normal',stem+'wacht',seed,second,third,p)
            add(typ,theme,kind,2,'normal',stem+'fürst',seed,third,None,p)
        singles=total-families*3
        used=set()
        for j in range(singles):
            # Each standalone uses a different theme/silhouette pair.
            theme=(j*5+ti*3)%12; ki=(j*7+j//12+ti)%12
            while (theme,ki) in used:ki=(ki+1)%12
            used.add((theme,ki));kind=kinds[ki]
            rarity='legendary' if j>=singles-legends else 'elite' if j>=singles-legends-5 else 'normal'
            stem=themes[theme]+NOUN[kind]
            if rarity=='legendary':stem+='archon'
            elif rarity=='elite':stem+='garde'
            lv=42 if rarity=='legendary' else 24 if rarity=='elite' else (2,4,6,8,10,14,18,22)[(j+ti)%8]
            add(typ,theme,kind,0,rarity,stem,200000+ti*10000+j*137,lv)
    assert serial==500
    Path('src/expansion-frontier.js').write_text('/* 500 original Frontier Weedmons; permanent IDs mx1827–mx2326. */\n(function(root){\nconst species='+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';\nif(typeof module!=="undefined"&&module.exports)module.exports=species;else root.MWFrontierSpecies=species;\n})(typeof globalThis!=="undefined"?globalThis:this);\n',encoding='utf8')
    # Curated artwork is canonical. Never silently replace it with the older
    # procedural placeholders when the catalog is regenerated.
    revision=Path('assets/monster-atlases/frontier-art.json')
    if revision.exists():
        manifest=json.loads(revision.read_text(encoding='utf8'))
        assert manifest['count']==serial and manifest['atlases']==list(range(28,33))
        for index in manifest['atlases']:
            assert Path(f'assets/monster-atlases/exp-{index}.png').is_file(), f'Missing curated atlas {index}'
        print('Generated', serial,'creatures; preserved the curated Frontier atlases.')
    else:
        for i,img in enumerate(sheets):img.save(f'assets/monster-atlases/exp-{28+i}.png',optimize=True)
        print('Generated', serial,'creatures and five transparent atlases.')
if __name__=='__main__':generate()
