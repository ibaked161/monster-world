import colorsys,json,sys
from PIL import Image
D='/home/claude/monster-world/assets/heroes/'
RIDER={'neon':['#151c25','#303f4b','#58717a','#111922','#4b8c84'],'ranger':['#30221d','#5b3928','#9e6544','#271c1b','#d9a367'],'ember':['#25151c','#72242b','#be4335','#25151c','#f9ba57']}
# neues Outfit: (Basis, Farbtransformation)
def hue_to(target,sat=1.0,light=0.0,keep_gold=False):
    def f(h,l,s):
        if keep_gold and 0.09<h<0.16 and s>0.4:return h,l,s
        return target/360,min(1,max(0,l+light)),min(1,s*sat)
    return f
OUT={
 'tidewalker':('ember',hue_to(205,1.0,0.02,keep_gold=True)),
 'sakura':('ember',hue_to(330,0.85,0.08,keep_gold=True)),
 'mossguard':('ranger',hue_to(125,0.7,-0.06)),
 'goldspark':('neon',None),
 'shadowgold':('ember',None),
}
def gold_neon(h,l,s):
    if 0.4<h<0.6 and s>0.2 and l>0.25:return 0.12,min(1,l+0.08),min(1,s*1.6)   # Mint-Leuchten -> Gold
    if 0.45<h<0.7:return 0.04,l*0.95,min(1,s*1.3+0.1)                          # Jacke -> warmes Dunkelbraun
    return h,l,s
def shadow(h,l,s):
    if 0.09<h<0.16 and s>0.4:return 0.13,l,s           # Gold bleibt
    return 0.72,l*0.55,s*0.25                            # Rot -> fast schwarz mit violettem Hauch
OUT['goldspark']=('neon',gold_neon);OUT['shadowgold']=('ember',shadow)
def protected(img):
    cols=set();W,H=img.size;fw,fh=40,56
    for fy in range(0,H,fh):
        for fx in range(0,W,fw):
            for y in range(fy,fy+12):
                for x in range(fx,fx+fw):
                    p=img.getpixel((x,y))
                    if p[3]>0:cols.add(p[:3])
    return cols
def skin(rgb):
    r,g,b=[v/255 for v in rgb];h,l,s=colorsys.rgb_to_hls(r,g,b)
    if 0.03<h<0.095 and s>0.2 and 0.72<l<0.9:return True          # Haut
    return False
def conv(rgb,f):
    r,g,b=[v/255 for v in rgb];h,l,s=colorsys.rgb_to_hls(r,g,b)
    if s<0.08 and (l<0.15 or l>0.9):return rgb       # Umrisse/Weiß lassen
    h,l,s=f(h,l,s);r,g,b=colorsys.hls_to_rgb(h,l,s);return tuple(round(v*255) for v in (r,g,b))
riders={}
HAIR=set()
def brownish(c):
    h,l,s_=colorsys.rgb_to_hls(*[v/255 for v in c]);return 0.015<h<0.11 and 0.05<l<0.62 and s_>0.2
for b in ('neon','ember','ranger','explorer'):
    for g in 'mw':
        im=Image.open(D+f'{b}-{g}.png').convert('RGBA')
        for fx in range(0,120,40):
            for (fy,rows) in ((0,12),(56,26),(112,14)):
                for y in range(fy,fy+rows):
                    for x in range(fx,fx+40):
                        p=im.getpixel((x,y))
                        if p[3] and brownish(p[:3]):HAIR.add(p[:3])
for name,(base,f) in OUT.items():
    for g in 'mw':
        src=Image.open(D+f'{base}-{g}.png').convert('RGBA');prot=protected(src)
        for suffix in ('','-preview'):
            im=Image.open(D+f'{base}-{g}{suffix}.png').convert('RGBA');px=im.load()
            for y in range(im.size[1]):
                for x in range(im.size[0]):
                    p=px[x,y]
                    fh=56 if im.size[1]>56 else 56;row=(y//56) if im.size[1]>56 else 0;cut={0:21,1:25,2:21}[row]
                    if p[3]==0 or (y%56)<cut or skin(p[:3]):continue
                    px[x,y]=conv(p[:3],f)+(p[3],)
            im.save(D+f'{name}-{g}{suffix}.png')
    riders[name]=['#%02x%02x%02x'%conv(tuple(int(c[i:i+2],16) for i in (1,3,5)),f) for c in RIDER[base]]
print(json.dumps(riders))
