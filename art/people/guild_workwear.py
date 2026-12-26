"""Cut a waistcoat and a pair of bib overalls over the town shirt's actual yoke."""
import math
import numpy as np
from people import base as B
from people.base import Y_CHEST
from lib.kit import PI


def surface(y,x,back=False,clearance=.013):
    # The bottom seam of the separate yoke stands 6.5 mm proud of the shirt.
    yoke=.007*B.sm(1.275,1.285,Y_CHEST+y)*(1-B.sm(1.3,1.42,Y_CHEST+y))
    return B.chest_z(Y_CHEST+y,x,back)+(-1 if back else 1)*(clearance+yoke)


def waistcoat(m):
    """Two fitted foreparts, a lower back, side seams and straps across the shoulders."""
    for lod in (1,2):
        near=lod==1
        n=13 if near else 7
        # Width of each forepart at waist, ribs, underarm, shoulder and neckline.
        pattern=[(-.190,.008,.165),(-.151,.004,.163),(-.098,.004,.167),
                 (-.033,.005,.180),(.037,.007,.205),(.074,.010,.208),
                 (.104,.024,.199),(.137,.041,.176),(.165,.055,.157),
                 (.191,.067,.146),(.214,.077,.136),(.228,.084,.120)]
        for k in (-1,1):
            B.cloth(m,'cloth2',1.25 if near else .55).mat(lod=lod)
            for back in (False,True):
                rows=[]
                for y,opening,edge in pattern:
                    lo=0 if back else opening
                    row=[]
                    for u in np.linspace(0,1,n):
                        x=k*(lo+(edge-lo)*u)
                        yy=y
                        if y<-.14 and not back:
                            yy-=.029*(1-B.sm(.03,.11,abs(x)))*B.sm(-.14,-.19,y)
                        z=surface(yy,x,back)
                        row.append((x,yy,z))
                    rows.append(row)
                B.grid(m,rows,(0,.04,0))
                if near and not back:
                    # Turn the opening back over itself. Its welt runs along the
                    # same cut and bends at the break of the V.
                    B.cloth(m,'top2',1.15)
                    edge_rows=[]
                    for row in rows:
                        x,y,z=row[0]
                        width=.011+.013*B.sm(.084,.158,y)
                        xx=x+k*width
                        edge_rows.append([(x,y,z+.003),(xx,y,surface(y,xx)+.0015)])
                    B.grid(m,edge_rows,(0,.04,0))
                    B.cloth(m,'cloth2',1.25)
            # Join the narrow shoulders across the yoke and the closed side
            # seams below the armholes. Above the armhole the shirt shows.
            bridge=[]
            for y,zfrac in ((.228,1),(.241,.65),(.246,0),(.240,-.65),(.228,-1)):
                ends=(.084,.120) if abs(zfrac)==1 else (.080,.115)
                bridge.append([(k*x,y,abs(zfrac)*surface(y,k*x,zfrac<0)) for x in ends])
            B.grid(m,bridge,(0,.05,0))
            side=[]
            for y,_,edge in pattern[:6]:
                side.append([(k*(edge+.006*math.sin(PI*t)),y,
                              surface(y,k*edge)*(1-t)+surface(y,k*edge,True)*t)
                             for t in np.linspace(0,1,5)])
            B.grid(m,side,(0,.04,0))
            if near:
                B.cloth(m,'top2',1.3)
                edge_rows=[]
                for u in np.linspace(0,1,7):
                    x=k*(.060+.081*u);y=-.053+.013*u
                    edge_rows.append([(x,y+dy,surface(y+dy,x)+offset)
                                      for dy,offset in ((.004,.001),(.005,.004),(-.004,.006),(-.007,.002))])
                B.grid(m,edge_rows,(0,-.04,0))
        if near:
            for y in (-.138,-.074,-.010,.052):
                x=.014
                m.fixed(0x69513a,surf='wood',rough=.42,texel=1.2,lod=1)
                m.cyl(.006,.0068,.003,12,at=(x,y,surface(y,x)+.004),rot=(PI/2,0,0))
    m.mat(lod=0)


def overalls(m):
    """Bib with a faced opening, buckled shoulder straps and a gusseted tool pocket."""
    for lod in (1,2):
        near=lod==1
        B.cloth(m,'bottom',1.45 if near else .65).mat(lod=lod)
        rows=[]
        for y,w in ((-.191,.151),(-.137,.134),(-.074,.124),(-.010,.110),(.048,.098),(.073,.092)):
            rows.append([(x*w,y,surface(y,x*w)) for x in (-1,-.72,-.38,0,.38,.72,1)])
        B.grid(m,rows,(0,0,0))
        for k in (-1,1):
            strap=[]
            for y,centre,back in ((.058,.080,False),(.092,.085,False),(.117,.089,False),
                (.139,.093,False),(.158,.095,False),(.177,.096,False),(.197,.097,False),
                (.215,.094,False),(.230,.087,False),(.241,.079,False),(.250,.073,False),
                (.255,.073,None),(.250,.073,True),(.235,.081,True),(.208,.081,True),
                (.16,.068,True),(.10,.048,True),(.04,.025,True),(-.03,-.006,True),
                (-.10,-.043,True),(-.166,-.076,True)):
                row=[]
                for d in (-.016,0,.016):
                    x=k*(centre+d)
                    z=-.003 if back is None else surface(y,x,back,.010+.002*(d==0))
                    row.append((x,y,z))
                strap.append(row)
            B.grid(m,strap,(0,.10,0))
            if near:
                x=k*.080;y=.070
                m.fixed(0x9b8966,surf='metal',metal=.63,rough=.48,texel=1.1)
                m.cyl(.008,.009,.004,12,at=(x,y,surface(y,x)+.007),rot=(PI/2,0,0))
                x=k*.091;y=.131
                for yy in (y-.007,y+.007):
                    m.box(.037,.003,.003,at=(x,yy,surface(yy,x)+.007),bevel=.001)
                for xx in (x-.017,x+.017):
                    m.strut((xx,y-.007,surface(y-.007,xx)+.006),(xx,y+.007,surface(y+.007,xx)+.006),.0018,.0018,seg=6)
                B.cloth(m,'bottom',1.45)
        if near:
            patch=[]
            for y,w,out in ((-.087,.032,.002),(-.075,.061,.005),(-.015,.062,.010),(-.006,.061,.013),(-.002,.061,.007)):
                patch.append([(x*w,y,surface(y,x*w)+out*(1-.65*abs(x))) for x in (-1,-.6,0,.6,1)])
            B.grid(m,patch,(0,-.05,0))
    m.mat(lod=0)


def tailor(m, opt):
    """Bind the lower course of every outer layer to the same ribs as the
    shirt. Keep the outfit tag on *each* influence for the LOD filter."""
    for tag in ('vest', 'overalls', 'shirtFront', 'mantle', 'apron'):
        chest = 'opt_'+tag
        index = m.bone_ix[chest]
        names = {'chest': chest,
                 'spine': opt(m, tag, 'spine', '_spine'),
                 'hips': opt(m, tag, 'hips', '_hips')}
        for face, bone in zip(m.F, m.f_bone):
            if bone != index:
                continue
            for v in face:
                y = m.V[v][1]
                if y < Y_CHEST + .06:
                    m.weights[v] = [(names[n],w) for n,w in B.w_torso(y)]
