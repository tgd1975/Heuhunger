"""Zeichnet Kulisse, Vordergrund und Heuschrift des Startbildschirms (320 x 180)."""
from PIL import Image, ImageDraw
import random
from figuren import h
W,H=320,180;G=152
wood=(202,154,96);woodl=(224,180,122);woodd=(158,112,66);dark=(46,40,50)
HAY=[(92,140,64),(122,170,78),(150,192,96),(182,208,120),(108,154,70)]
F57={'H':"10001100011000111111100011000110001",'E':"1111110000100001111010000100001 1111".replace(' ',''),'U':"1000110001100011000110001100010 1110".replace(' ',''),'N':"1000111001101011001110001100011 0001".replace(' ',''),'G':"0111110000100001011110001100010 1110".replace(' ',''),'R':"1111010001100011111010100100101 0001".replace(' ','')}
def letter(ch,seed,sc=4):
    im=Image.new('RGBA',(5*sc+8,7*sc+8));px=im.load();rnd=random.Random(seed);d=ImageDraw.Draw(im)
    cells=[(i%5,i//5) for i,b in enumerate(F57[ch]) if b=='1']
    for cx,cy in cells:
        for y in range(sc):
            for x in range(sc): px[4+cx*sc+x,4+cy*sc+y]=HAY[int(h(cx*sc+x,(cy*sc+y)//1,seed)*5)]+(255,)
    for cx,cy in cells:
        for _ in range(4):
            x=4+cx*sc+rnd.randrange(sc);y=4+cy*sc+rnd.randrange(sc)
            d.line((x,y,x+rnd.randint(-4,4),y+rnd.randint(-2,2)),fill=rnd.choice(HAY)+(255,))
    # Schatten
    sh=Image.new('RGBA',im.size);a=im.split()[3];sh.paste((92,62,38,255),(1,1),a.crop((0,0,im.width-1,im.height-1)));sh.alpha_composite(im);return sh
bg=Image.new('RGBA',(W,H),(214,168,112,255));d=ImageDraw.Draw(bg);R=d.rectangle
for i,y in enumerate(range(0,G,19)):   # Bretterwand
    for yy in range(y,min(y+19,G)):
        for x in range(W):
            if h(x//9,yy,7)>.86: bg.putpixel((x,yy),(204,156,102,255))
    R((0,y,W,y),fill=(178,130,82));R((0,y+1,W,y+1),fill=(226,184,130))
for x,y in((30,66),(118,104),(210,28),(296,86),(150,12),(12,120)): d.ellipse((x,y,x+4,y+3),fill=(150,100,62));d.point((x+2,y+1),fill=(110,72,46))
R((0,0,5,G),fill=wood);R((5,0,5,G),fill=woodd);R((W-6,0,W,G),fill=wood);R((W-6,0,W-6,G),fill=woodd)
R((0,G,W,H),fill=(228,200,152))
for y in range(G,H):
    for x in range(W):
        v=h(x//2,y,9)
        if v>.7: bg.putpixel((x,y),(244,224,184,255))
        elif v<.2: bg.putpixel((x,y),(204,172,122,255))
rnd=random.Random(3)
def hay(dd,cx,base,w,hh,n,r):
    for i in range(n):
        x=max(cx-w*.52,min(cx+w*.52,cx+r.gauss(0,w/3)));t=max(0,1-abs(x-cx)/(w/2));y=base-r.random()*hh*t;a=r.uniform(-6,6)
        dd.line((x,y,x+a,y-r.uniform(-2,3)),fill=r.choice(HAY))
for i in range(130):
    x=rnd.randrange(W);y=rnd.randrange(G+1,H);d.line((x,y,x+rnd.randint(-5,5),y+rnd.randint(-1,1)),fill=rnd.choice(HAY))
# Haeuschen rechts
wh=(240,232,216);wd=(208,196,176)
R((236,108,296,G+2),fill=wh);R((290,108,296,G+2),fill=wd);d.polygon([(230,108),(235,101),(297,101),(302,108)],fill=(250,244,232));R((230,108,302,109),fill=wd)
d.ellipse((242,114,256,128),fill=wd);d.ellipse((244,116,254,126),fill=(70,60,66));R((248,116,249,126),fill=wd);R((244,120,254,121),fill=wd)
d.pieslice((260,116,286,142),180,360,fill=dark);R((260,129,286,G+2),fill=dark)
# Heubruecke links (Vordergrund)
fg=Image.new('RGBA',(W,H));f=ImageDraw.Draw(fg)
f.rectangle((14,124,20,G+3),fill=woodd);f.rectangle((86,124,92,G+3),fill=woodd)
f.rectangle((8,120,98,125),fill=wood);f.rectangle((8,120,98,120),fill=woodl);f.rectangle((8,125,98,125),fill=woodd)
hay(f,53,121,92,24,620,rnd)
d.rectangle((21,126,85,G),fill=(120,82,54));d.rectangle((21,126,85,131),fill=(92,62,44))
NAME="HEUHUNGER";L=[letter(c,i+2) for i,c in enumerate(NAME)];LX=[34+i*28 for i in range(9)];LY=18

BISSE=[(0,26,9),(26,30,10),(10,16,9),(26,10,10),(4,4,12)]
def rstufe(k):
    """Das R der Heuschrift nach k Bissen; ab 6 ist es weg."""
    im=L[8].copy();dd=ImageDraw.Draw(im)
    if k>=6: return Image.new('RGBA',im.size)
    for bx,by,r in BISSE[:k]: dd.ellipse((bx-r,by-r,bx+r,by+r),fill=(0,0,0,0))
    return im
def schild():
    im=Image.new('RGBA',(67,105));dd=ImageDraw.Draw(im)
    for x in(10,55): dd.rectangle((x,0,x+1,24),fill=(120,84,54))
    dd.rectangle((0,24,66,103),fill=woodd);dd.rectangle((1,25,65,101),fill=wood);dd.rectangle((1,25,65,25),fill=woodl)
    return im
def bueschel(voll):
    im=Image.new('RGBA',(28,14));hay(ImageDraw.Draw(im),14,13,16,7,70 if voll else 28,random.Random(8));return im
