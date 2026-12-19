#!/usr/bin/env python3
"""Erzeugt themes.css: Farb-Designs fürs Handy (Einstellungen-App) aus style.css.
Aufruf: python3 tools/gen-themes.py  (nach Änderungen an Handy-Styles erneut ausführen)"""
import re,colorsys,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
css=open(os.path.join(ROOT,'style.css'),encoding='utf-8').read()
TOK=['.place','phone','app-','beast','evo-','.msg','rank-','home-','wp-','legend']
def hx(c):
    c=c.lstrip('#')
    if len(c) in(3,4):c=''.join(ch*2 for ch in c)
    a=c[6:8] if len(c)==8 else ''
    r,g,b=(int(c[i:i+2],16)/255 for i in(0,2,4));return r,g,b,a
def out(r,g,b,a):return '#%02x%02x%02x%s'%(round(r*255),round(g*255),round(b*255),a)
def dark(h,l,s):
    if s>0.3 and 0.22<l<0.62:return h,min(0.62,l+0.06),s
    return h,0.08+(1-l)*0.84,s*0.6
def night(h,l,s):
    h2,l2,s2=dark(h,l,s)
    if not(s>0.3 and 0.22<l<0.62):return 0.63,l2,0.28
    return 0.6 if s<0.5 else h2,l2,s2
def sakura(h,l,s):
    if s<0.22:return 0.94,l,max(s,0.35 if l>0.5 else 0.25)
    return 0.93,l,s
def ocean(h,l,s):
    if s<0.22:return 0.55,l,max(s,0.3 if l>0.5 else 0.25)
    return 0.56,l,s
GB=[(0x0f,0x38,0x0f),(0x30,0x62,0x30),(0x6f,0x94,0x1a),(0x9b,0xbc,0x0f),(0xc8,0xda,0x8a)]
def retro_rgb(r,g,b):
    y=0.3*r+0.59*g+0.11*b;i=0 if y<0.25 else 1 if y<0.75 else 2 if y<0.9 else 3 if y<0.97 else 4
    return tuple(v/255 for v in GB[i])
THEMES={'dunkel':dark,'nacht':night,'sakura':sakura,'ozean':ocean,'retro':None}
def conv(fn,c):
    r,g,b,a=hx(c)
    if fn is None:r,g,b=retro_rgb(r,g,b);return out(r,g,b,a)
    h,l,s=colorsys.rgb_to_hls(r,g,b);h,l,s=fn(h,l,s);r,g,b=colorsys.hls_to_rgb(h,max(0,min(1,l)),max(0,min(1,s)));return out(r,g,b,a)
COLOR_PROPS=('background','color','border','box-shadow','outline','fill','stroke','text-shadow')
# einfache Regel-Zerlegung (überspringt @keyframes/@media)
rules=[];i=0;depth=0
for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',css):
    rules.append((m.group(1).strip(),m.group(2)))
res=[]
for name,fn in THEMES.items():
    for sel,body in rules:
        if sel.startswith('@') or sel.startswith('from') or sel.startswith('to') or re.match(r'^\d+%',sel):continue
        if not any(t in sel for t in TOK):continue
        if any(k in sel for k in ('phone-bar','phone-status')):continue
        if name in('dunkel','nacht') and any(k in sel for k in ('app-home','phone-bar','phone-status','home-','app-icon','phone-overlay')) or re.match(r'^\.phone\s*$',sel):continue
        decls=[]
        for d in body.split(';'):
            if ':' not in d:continue
            p,v=d.split(':',1);p=p.strip()
            if not p.startswith(COLOR_PROPS) or '#' not in v:continue
            decls.append(p+':'+re.sub(r'#[0-9a-fA-F]{3,8}\b',lambda m:conv(fn,m.group(0)),v.strip()))
        if not decls:continue
        sels=[]
        for s in sel.split(','):
            s=s.strip()
            if not s:continue
            sels.append('.phone.t-'+name+s[len('.phone'):] if re.match(r'^\.phone(?![\w-])',s) else '.phone.t-'+name+' '+s)
        res.append(','.join(sels)+'{'+';'.join(decls)+'}')
# ---------- Spiel-Menüs (Team, Tasche, Läden, Dialoge, Box …) im dunklen Overlay ----------
MENU_SKIP=('phone','app-','beast','evo-','.msg','rank-','home-','wp-','legend','battle','move','.type','hp','xp-','rarity','status','shiny','hearts','mark','lvl-up','reward','egg','wall-','theme-','caught',':root','html','body','#game','.hud','toast','fish','mount','auto-btn','cam')
def is_theme_hue(h,l,s):return s<0.35 or 0.18<h<0.5
def m_dark(h,l,s):return (h,l,s*0.12) if is_theme_hue(h,l,s) else (h,l,s)
def m_night(h,l,s):return (0.62,l,max(0.22,min(0.45,s))) if is_theme_hue(h,l,s) else (h,l,s)
def m_sakura(h,l,s):return (0.93,l,max(0.25,min(0.5,s))) if is_theme_hue(h,l,s) else (h,l,s)
def m_ocean(h,l,s):return (0.54,l,max(0.25,min(0.55,s))) if is_theme_hue(h,l,s) else (h,l,s)
MENU={'dunkel':m_dark,'nacht':m_night,'sakura':m_sakura,'ozean':m_ocean,'retro':None}
for name,fn in MENU.items():
    for sel,body in rules:
        if sel.startswith('@') or sel.startswith('from') or sel.startswith('to') or re.match(r'^\d+%',sel):continue
        if any(t in sel for t in MENU_SKIP):continue
        decls=[]
        for d in body.split(';'):
            if ':' not in d:continue
            p,v=d.split(':',1);p=p.strip()
            if not p.startswith(COLOR_PROPS) or '#' not in v:continue
            decls.append(p+':'+re.sub(r'#[0-9a-fA-F]{3,8}\b',lambda m:conv(fn,m.group(0)),v.strip()))
        if not decls:continue
        sels=[]
        for x_ in sel.split(','):
            x_=x_.strip()
            if not x_:continue
            sels.append('#monsterOverlay.t-'+name+x_[len('.monster-overlay'):] if re.match(r'^\.monster-overlay(?![\w-])',x_) else '#monsterOverlay.t-'+name+' '+x_)
        res.append(','.join(sels)+'{'+';'.join(decls)+'}')
open(os.path.join(ROOT,'themes.css'),'w',encoding='utf-8').write('/* automatisch erzeugt von tools/gen-themes.py – nicht von Hand bearbeiten */\n'+'\n'.join(res)+'\n')
print(len(res),'Regeln')
