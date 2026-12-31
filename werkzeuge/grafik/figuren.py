"""Zeichnet Muffin und Brownie in allen Posen. Fellmuster: muffin() und brownie()."""
from PIL import Image
import math
def h(x,y,s=0):
    n=(x*374761393+y*668265263+s*1442695041)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffff)/65535
C=dict(blk=(38,34,44),blk2=(62,56,70),rust=(176,92,46),rust2=(208,122,66),wht=(246,240,230),wht2=(212,202,198),
 bei=(226,182,126),bei2=(242,208,158),beis=(192,146,96),agu=(92,78,70),agu2=(134,112,90),pink=(232,160,150),pinkd=(196,120,116),eye=(16,14,20),shine=(255,255,255),out=(30,24,32),oute=(84,58,44))
def muffin(u,s,x,y):
    j=(h(x//2,y//2,3)-.5)*.05; u+=j
    if u>.80: return 'wht' if not(s>.62 and u<.87) else 'wht'
    if u>.72: return 'blk' if s<.55 else 'rust'
    if u>.52: return 'rust2' if s<-.45 else ('rust' if s<.75 else 'wht2')
    if u>.27: return 'blk2' if s<-.6 else 'blk'
    if u>.15: return 'rust' if s<.55 else 'blk'
    return 'blk2' if s<-.6 else 'blk'
def brownie(u,s,x,y):
    j=(h(x//2,y//2,5)-.5)*.05; u+=j
    ag='agu2' if h(x,y,1)>.66 else 'agu'
    if u>.93: return 'wht'
    if u>.72:
        if s<-.35: return 'wht' if u>.80 else ag
        return ag if s<.35 else 'bei'
    if u>.54: return 'bei2' if s<-.5 else ('bei' if s<.7 else 'beis')
    if u>.38: return ag if s<.35 else 'bei'
    if u>.25: return 'bei2' if s<-.5 else ('bei' if s<.7 else 'beis')
    return ag if s<.6 else 'beis'
def spine(pts,n=160):
    # catmull-rom through (x,y,r)
    P=[pts[0]]+pts+[pts[-1]];o=[];m=len(pts)-1
    for i in range(n+1):
        t=i/n*m;k=min(int(t),m-1);f=t-k;a,b,c,d=P[k:k+4]
        o.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(-a[q]+3*b[q]-3*c[q]+d[q])*f**3) for q in range(3)))
    return o
POSE={
 'stehen':dict(sz=(38,22),sp=[(8,12,7.2),(15,10.4,8.8),(22,10.6,8.2),(28,11.5,6.8),(33,13.5,3.8)],ear=(24,6),eye=(29,10),nose=(36,13),feet=[(8,20),(12,20),(23,20),(27,20)],fl=True),
 'laufen':dict(sz=(38,22),sp=[(8,11.5,7),(15,10,8.4),(22,10,7.9),(28,10.5,6.7),(33.5,12.3,3.8)],ear=(24,5),eye=(29,9),nose=(36,12),feet=[(5,19),(14,20),(20,20),(29,19)],fl=True),
 'kriechen':dict(sz=(42,12),sp=[(7,6.6,4.4),(16,6,5.2),(24,6,5),(32,6.4,4.6),(37.5,7.6,2.8)],ear=(27,3),eye=(33,5),nose=(40,7),feet=[(6,10),(12,10),(25,10),(30,10)],fl=True),
 'schnuppern':dict(sz=(42,22),sp=[(8,11,6.7),(15,10.5,7.8),(23,12,7),(30,14.5,5.6),(36.5,17.2,3.2)],ear=(26,8),eye=(32,13),nose=(39,18),feet=[(8,20),(12,20),(23,20),(27,20)],fl=True),
 'maennchen':dict(sz=(26,35),sp=[(9,26,7.2),(10,20,7.6),(11.5,13.5,6.5),(14.5,8,5.7),(20,7,3.2)],ear=(9,5),eye=(16,6),nose=(22,6),feet=[(9,33),(14,33)],paws=[(18,18),(19,14)],fl=True),
 'popcornen':dict(sz=(38,30),sp=[(8,15.5,6.4),(14,10,7.7),(21,8.6,7.4),(27,10.5,6.2),(32,14,3.4)],ear=(22,4),eye=(28,10),nose=(34,15),feet=[(3,22),(8,24),(20,18),(25,19)],fl=True),
 # Gegenschritt zu laufen: Beine unter dem Bauch, Körper einen Pixel höher
 'laufen2':dict(sz=(38,23),sp=[(8.5,12,7),(15,10,8.6),(22,10,8),(28,10.7,6.7),(33.2,12.6,3.8)],ear=(24,5),eye=(29,9),nose=(36,12),feet=[(9,21),(13,20),(19,21),(24,20)],fl=True),
 'kriechen2':dict(sz=(42,12),sp=[(8,6.4,4.6),(16,5.8,5.3),(24,6,5.1),(31.5,6.4,4.6),(37,7.6,2.8)],ear=(27,3),eye=(33,5),nose=(39,7),feet=[(9,10),(15,10),(22,10),(27,10)],fl=True),
 'springen':dict(sz=(43,25),sp=[(9,15,6.4),(16,11.5,7.6),(24,9.5,7.2),(31,8.6,6.1),(37,9.2,3.5)],ear=(27,3),eye=(33,7),nose=(40,9),feet=[(1,21),(5,22),(29,17),(34,15)],fl=True),
 'fressen':dict(sz=(40,22),sp=[(8,11,7.2),(15,9.8,8.4),(22,11.4,7.6),(28.5,14,6.6),(33.5,16.6,4)],ear=(24,7),eye=(30,11),nose=(36,17),feet=[(8,20),(12,20),(22,20),(26,20)],backe=(28,16),fl=True),
 'schreck':dict(sz=(42,29),sp=[(10,17,7.4),(17,14.5,8.8),(24,14.2,8.4),(30,15,7),(35,16.6,4)],ear=(26,8),eye=(31,12),nose=(38,16),feet=[(8,27),(13,27),(24,27),(29,27)],gestraeubt=True,fl=True),
 'rund':dict(sz=(43,34),sp=[(13,18,11),(17,16.6,14.6),(22,16.6,15.2),(28.5,18.5,11),(35.4,21,5.4)],ear=(27,8),eye=(32,14),nose=(40,21),feet=[(11,32),(16,32),(23,32),(28,32)],backe=(31,21),fl=True),
}
def straeube(ins,sp,W,H):
    """Gesträubtes Fell: spitze Büschel, die von Rücken und Hinterteil nach hinten oben stehen."""
    def buschel(i,nx,ny):
        sx,sy,r=sp[i]
        for halb in range(8):
            weit=halb/2;breit=4-int(weit)
            bx,by=sx+nx*(r+weit-.6)-weit*.6,sy+ny*(r+weit-.6)
            for k in range(breit):
                k-=(breit-1)/2;q=(round(bx-ny*k),round(by+nx*k))
                if 0<=q[0]<W and 0<=q[1]<H and q not in ins: ins[q]=(i/(len(sp)-1),-.5)
    for i in range(6,int(len(sp)*.72),22):
        a=sp[max(0,i-2)];c=sp[i+2];tx,ty=c[0]-a[0],c[1]-a[1];L=math.hypot(tx,ty)
        buschel(i,ty/L,-tx/L)
    for nx,ny in((-.72,-.69),(-.98,-.2),(-.95,.3)): buschel(0,nx,ny)
def draw(who,pose):
    """pose: ein Name aus POSE oder ein eigenes Wörterbuch gleicher Bauart (klein: kleines Ohr)."""
    p=pose if isinstance(pose,dict) else POSE[pose];W,H=p['sz'];im=Image.new('RGBA',(W,H));px=im.load();sp=spine(p['sp']);col=muffin if who=='muffin' else brownie
    foot=C['blk2'] if who=='muffin' else C['pinkd']
    for i,(fx,fy) in enumerate(p['feet']):
        c=foot
        if who=='muffin' and i==1: c=C['wht2']
        for dx in range(4):
            for dy in range(2 if fy+1<H else 1):
                if 0<=fx+dx<W: px[fx+dx,fy+dy]=c+(255,)
        for dy in (1,2,3):
            for dx in range(0,3):
                if fy-dy>=0: px[fx+dx,fy-dy]=c+(255,)
    ins={}
    for y in range(H):
        for x in range(W):
            b=9;bi=0
            for i,(sx,sy,r) in enumerate(sp):
                d=math.hypot(x-sx,y-sy)/r
                if d<b:b=d;bi=i
            if b<1:
                i=bi;a=sp[max(0,i-2)];c=sp[min(len(sp)-1,i+2)]
                tx,ty=c[0]-a[0],c[1]-a[1];L=math.hypot(tx,ty) or 1
                s=((x-sp[i][0])*(-ty)+(y-sp[i][1])*tx)/L/sp[i][2]
                ins[x,y]=(i/(len(sp)-1),s)
    if p.get('gestraeubt'): straeube(ins,sp,W,H)
    for (x,y),(u,s) in ins.items():
        c=C[col(u,s,x,y)]
        edge=[(x+a,y+b) in ins for a,b in((1,0),(-1,0),(0,1),(0,-1))]
        if not all(edge):
            k=.62 if who=='brownie' else .6
            if c==C['wht']: c=(186,170,168)
            else: c=tuple(int(v*k) for v in c)
        elif s>.7: c=tuple(int(v*.85) for v in c)
        px[x,y]=c+(255,)
    def P(x,y,c):
        if 0<=x<W and 0<=y<H: px[x,y]=c+(255,)
    for (x,y) in p.get('paws',[]):
        for dx in range(5): P(x+dx-2,y,foot);P(x+dx-2,y+1,foot)
        P(x+3,y+1,C['pink'] if who=='brownie' else C['blk'])
    ex,ey=p['ear'];ed=C['rust'] if who=='muffin' else C['pink'];eo=(96,50,34) if who=='muffin' else C['agu']
    small=p.get('klein',pose in('kriechen','kriechen2'))
    shape=["oo..","oeeo","oeeo",".oo."] if small else [".oo..","oeeo.","oeeeo",".oeeo","..oo."]
    for r,row in enumerate(shape):
        for c,k in enumerate(row):
            if k!='.': P(ex+c-2,ey+r-1,eo if k=='o' else ed)
    if who=='muffin':  # schwarzer Augenfleck + Wirbel
        x,y=p['eye']
        for dy in range(-2,4):
            for dx in range(-3,2):
                if abs(dx+.5)+abs(dy-.5)<4 and (x+dx,y+dy) in ins: P(x+dx,y+dy,C['blk'])
        cx=ex+4;
        for y2 in range(0,H):
            if (cx,y2) in ins:
                P(cx,y2-1,C['wht']);P(cx-1,y2,C['wht2']);P(cx+1,y2-1,C['wht']);P(cx,y2,C['wht']);break
    x,y=p['eye']
    if who=='brownie':
        for dx,dy in((-1,-1),(0,-1),(1,-1),(2,0),(2,1),(-1,0),(-1,1),(0,2),(1,2)):
            if (x+dx,y+dy) in ins: P(x+dx,y+dy,C['bei2'])
    for a in(0,1):
        for b in(0,1):P(x+a,y+b,C['eye'])
    if who=='muffin': P(x-1,y+2,C['blk2']);P(x+2,y,C['wht2'])
    P(x+1,y,C['shine'])
    if p.get('gestraeubt'):  # weit aufgerissenes Auge
        for a in range(-1,4):
            for b in range(-1,4):
                if (a in(-1,3))+(b in(-1,3))<2: P(x+a,y+b,C['wht'] if (a in(-1,3) or b in(-1,3)) else C['eye'])
        P(x+2,y,C['shine'])
    if 'backe' in p:  # volle Backe: helle Rundung mit Schatten darunter
        bx,by=p['backe'];hell,tief=(C['wht'],C['wht2']) if who=='muffin' else (C['bei2'],C['beis'])
        for dx in range(-2,3):
            for dy in range(-2,3):
                if abs(dx)+abs(dy)<4 and (bx+dx,by+dy) in ins: P(bx+dx,by+dy,tief if dy>1 or (dy>0 and dx>0) else hell)
    nx,ny=p['nose'];P(nx,ny,C['pinkd']);P(nx-1,ny,C['pink']);P(nx,ny-1,C['pink'])
    return im
