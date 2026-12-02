"""A tailored yard coat and cloth flat cap on the articulated townsfolk skeleton."""
import math
import bpy
from pathlib import Path
from lib.kit import Model, PI
from people import base as B, folk, complexion
from lib.kit import SLOTS
import numpy as np

TEX=1024
SLEEVE_SPREAD=math.radians(32)


def coat_shell(m, rows):
    # Cut the two armscyes out of the coat panels. The sleeves start at these exact
    # edge vertices, so the underarm, front and shoulder remain sewn as the arm lifts.
    count=len(rows[0])
    vertices=[p for row in rows for p in row]
    faces=[]
    weights={}
    for r in range(len(rows)-1):
        for j in range(count-1):
            if 3 <= r < 6 and (3 <= j < 12 or 20 <= j < 29):
                continue
            a=r*count+j
            faces.append((a,a+1,a+1+count,a+count))
    faces=B.oriented(vertices,faces,(0,0,0))
    edge=[(6,j) for j in range(3,13)]+[(r,12) for r in (5,4,3)]
    edge+=[(3,j) for j in range(11,2,-1)]+[(r,3) for r in (4,5)]
    for side,k in B.SIDES:
        upper,fore='coatU_'+side,'coatF_'+side
        clavicle='coatCl_'+side
        # The clavicle carries the outer chest and the sleeve crest when an arm lifts.
        for i,(x,y,z) in enumerate(vertices[:count*len(rows)]):
            side_share=B.sm(.075,.198,k*x)*B.sm(-.10,.13,y)
            if side_share>0:
                weights[i]=B.blend('chest',clavicle,side_share)
        rim=[r*count+(j if k>0 else count-1-j) for r,j in edge]
        angles=[math.atan2((vertices[i][2]-.007)/.125,(vertices[i][1]-.11)/.108) for i in rim]
        for i,angle in zip(rim,angles):
            arm_share=.31+.07*math.cos(angle)
            chest_share=.58*(1-math.cos(angle))/2
            weights[i]=[('chest',chest_share), (clavicle,1-arm_share-chest_share), (upper,arm_share)]
        last=rim
        # Offset the crown and the underarm independently. The high outer sleeve
        # rounds over the deltoid before dropping into the steeper upper-arm cut.
        # height, half height, axis x, lateral radius, depth, upper/forearm weights
        stations=[
            (.110,.105,.211,.030,.125,.54,0),
            (.092,.104,.223,.052,.119,.78,0),
            (.065,.088,.232,.060,.107,.92,0),
            (.026,.060,.230,.065,.096,1,0),
            (-.024,.029,.218,.071,.087,1,0),
            (-.056,.013,.208,.070,.082,.90,.10),
            (-.091,.006,.203,.070,.082,.51,.49),
            (-.124,.001,.201,.068,.080,.10,.90),
            (-.161,0,.201,.067,.077,0,1),
            (-.224,0,.200,.061,.069,0,1),
            (-.306,0,.200,.053,.055,0,1),
            (-.356,0,.200,.047,.048,0,1),
            (-.363,0,.200,.046,.046,0,1),
            (-.362,0,.200,.040,.040,0,1)]
        for height,lift,axis,rx,rz,uw,fw in stations:
            current=[]
            for a in angles:
                cs,sn=math.cos(a),math.sin(a)
                # The elbow has eased cloth on its outside and a pair of shallow
                # diagonal compression folds in front. Keep these out of the shoulder.
                folds=math.exp(-((height+.094)/.077)**2)
                relief=folds*(.003+.003*sn)*math.cos(105*height+2.1*cs)
                current.append(len(vertices))
                vertices.append((k*(axis+(rx+relief)*cs),height+lift*cs,(rz+relief)*sn))
                idx=current[-1]
                weights[idx]=[(n,w) for n,w in [(clavicle,1-uw-fw),(upper,uw),(fore,fw)] if w>0.0001]
            for j,i in enumerate(last):
                jj=(j+1)%len(last)
                f=(i,last[jj],current[jj],current[j])
                faces.append(f if k<0 else tuple(reversed(f)))
            last=current
    # Bake the coat in a relaxed A-pose so the hanging bind arm does not paint a
    # black impression of the torso into its inner sleeve. The lining joints hold
    # this spread in the inverse bind; the animated hand and elbow retain their reach.
    for i,ws in weights.items():
        x,y,z=vertices[i]
        k=1 if x>0 else -1
        dx,dy=x-k*B.SK['shX'],y-B.SK['shY']
        angle=k*SLEEVE_SPREAD*sum(w for name,w in ws if name.startswith(('coatU_','coatF_')))
        c,s=math.cos(angle),math.sin(angle)
        vertices[i]=(k*B.SK['shX']+c*dx-s*dy,B.SK['shY']+s*dx+c*dy,z)
    # A single smooth surface carries cloth normals across both seams.
    result=m.mesh(vertices,faces,recalc=False)
    for i,ws in weights.items():
        m.weights[result.start+i]=ws


def yard_coat(m):
    m.on('chest')
    B.cloth(m,'top',2.0)
    # Open coat fronts meet at the fastened waist and break outward at the lapels.
    sections=[(-.32,.184,.139,.078),(-.23,.19,.14,.042),(-.12,.178,.139,.012),
              (.00,.201,.15,.011),(.10,.221,.165,.041),(.17,.229,.16,.070),
              (.215,.193,.134,.102),(.252,.12,.097,.077)]
    rows=[]
    for y,rx,rz,gap in sections:
        start=math.asin(gap/rx)
        row=[]
        for j in range(33):
            angle=start+(2*PI-2*start)*j/32
            fold=(.0035+.004*max(0,-4*y))*math.sin(9*angle+.8*y)
            row.append(((rx+fold)*math.sin(angle),y,(rz+fold)*math.cos(angle)+.008))
        rows.append(row)
    coat_shell(m,rows)
    # The shirt front is a set-in panel behind the lapel opening. It shares both edge curves.
    B.cloth(m,'cloth2',1.8)
    bib=[]
    for row in rows:
        r,l=row[0],row[-1]
        bib.append([(l[0],l[1],l[2]-.003),(0,r[1],r[2]+.003),(r[0],r[1],r[2]-.003)])
    B.grid(m,bib,(0,0,0))
    def front(x,y):
        levels=[row[0] for row in sections]
        rx=np.interp(y,levels,[row[1] for row in sections])
        rz=np.interp(y,levels,[row[2] for row in sections])
        return rz*math.sqrt(max(0,1-(x/rx)**2))+.017
    B.cloth(m,'top2',2)
    for side in [-1,1]:
        # Faced lapel is a sewn fold of the coat front.
        lp=[(.012,-.012),(.041,.108),(.10,.248),(.139,.218),(.115,.183),(.135,.17)]
        verts=[(side*x,y,front(x,y)) for x,y in lp]
        m.mesh(verts,[tuple(range(len(verts))) if side<0 else tuple(reversed(range(len(verts))))],recalc=False)
        B.cloth(m,'top',1.5)
        folk.slab(m,[side*.123-.044,side*.123,side*.123+.044],[-.118,-.105,-.09],.031)
        B.cloth(m,'top2',1.4)
    for y in [-.16,-.077,.010]:
        m.fixed(0x493e32,surf='leather',metal=.04,rough=.59,texel=1.1)
        m.cyl(.010,.010,.007,10,at=(.022,y,front(.022,y)),rot=(PI/2,0,0))
    # A narrow rolled collar follows the neck; the shirt underneath is visible in the V.
    B.cloth(m,'top2',1.5)
    B.stand_collar(m,'cloth2',1.4)
    for k in (-1,1):
        collar=[(.009,.221),(.047,.252),(.086,.237),(.059,.181)]
        points=[(k*x,y,front(x,y)+.009) for x,y in collar]
        m.mesh(points,[tuple(range(4)) if k>0 else (3,2,1,0)],recalc=False)


def flat_cap(m):
    m.on('head')
    B.cloth(m,'top2',2.3)
    rows=[]
    for y,rx,rz,cz in [(.053,.147,.154,-.002),(.068,.153,.168,.002),(.095,.152,.181,.003),
                        (.125,.127,.153,-.016),(.153,.075,.115,-.038),(.156,.012,.020,-.050)]:
        ring=[]
        for j in range(32):
            a=2*PI*j/32
            ring.append((rx*math.sin(a),B.HC+y+.020*max(0,(y-.06)/.11)-.026*max(0,math.cos(a))**2,cz+rz*math.cos(a)))
        rows.append(ring)
    m.loft(rows,close_start=False)
    B.cloth(m,'top2',1.3)
    peak=[]
    for i in range(15):
        a=(i/14-.5)*1.86;x=math.sin(a);c=math.cos(a)
        back=(.148*x,B.HC+.050-.017*abs(x),.157*c)
        front=(.158*x,B.HC+.044-.021*abs(x),.193*c)
        peak.append([back,front,(front[0],front[1]-.006,front[2]),(back[0],back[1]-.006,back[2])])
    m.loft(peak)


def make():
    from people import skin_atlas
    m=Model('odell')
    m.skin_study='yardmaster'
    m.finish_atlas=skin_atlas.finish_atlas
    B.skeleton(m)
    B.pelvis(m);B.legs(m);B.belt(m)
    for side,k in B.SIDES:
        length=B.SK['upper']
        m.bone('coatCl_'+side,'chest',(k*.076,.219,0))
        m.bone('coatU_'+side,'armU_'+side,(0,0,0))
        m.bone('coatF_'+side,'armF_'+side,(k*length*math.sin(SLEEVE_SPREAD),length*(1-math.cos(SLEEVE_SPREAD)),0))
    B.hands(m,'skin',seg=7)
    B.boots(m,'boots',cuff=('leather',),strap=True)
    B.head(m);B.eyes(m)
    yard_coat(m);flat_cap(m)
    return B.remember(m)


def post(rgba,gb,cover):
    out=complexion.paint(B.face_post(B.people_post(rgba,gb,cover),gb,cover),gb,cover,'odell')
    # Shallow drape from each shoulder towards the placket, plus the broken twill of the wool.
    x,y,z=np.moveaxis(gb['pos'],2,0)
    ids=np.rint(gb['ids'][...,1])
    wool=cover & ((ids==SLOTS.index('top'))|(ids==SLOTS.index('top2')))
    h=y-B.Y_CHEST
    crease=.020*np.sin(88*h+48*np.abs(x)+2.2*np.sin(23*x+12*h))
    crease+=.011*np.sin(133*z+37*y+3*np.cos(x*17))
    twill=np.sin(1600*(x+.45*z)+880*h)*np.cos(750*h-1050*z)
    out[...,:3][wool]*=(.96+crease+.034*twill)[wool,None]
    # Register the photographed wool and linen to the finished cut. They remain independently lit.
    study=bpy.data.images.load(str(Path(__file__).parent/'paint'/'wardrobe.webp'))
    w,hp=study.size
    pixels=np.empty(w*hp*4,dtype=np.float32)
    study.pixels.foreach_get(pixels)
    bpy.data.images.remove(study)
    tile=pixels.reshape(hp,w,4)[::-1,:w//2,:3]
    panel=cover & ((ids==SLOTS.index('cloth2'))|wool) & (y>.82)&(y<1.445)
    xx=x[panel]; yy=y[panel]; zz=z[panel]
    linen=ids[panel]==SLOTS.index('cloth2')
    side=np.sign(xx)
    # Stay on the coat side of the lapel and carry the same nap around the back.
    v=np.clip((1.437-yy)/.594,.045,.96)
    u=np.clip(.50+xx*1.22,.19,.81)
    opening=np.interp(v,[0,.10,.19,.31,.60,1],[.09,.075,.05,.015,.007,.004])
    u=.50+side*np.maximum(np.abs(u-.50),opening+.015)
    u=np.where(zz<.0,.25+.065*np.sin(xx*12+zz*15),u)
    u=np.where(linen,.50+xx*.58,u); v=np.where(linen,np.clip((1.435-yy)*.72+.045,.045,.29),v)
    # Register the wool inside the photographed sleeve rather than projecting
    # its outside edge, or the light background becomes a stripe on the deltoid.
    arm_depth=(yy-B.Y_SHOULDER)*math.cos(SLEEVE_SPREAD)-(np.abs(xx)-B.SK['shX'])*math.sin(SLEEVE_SPREAD)
    sleeve_v=np.clip(.18-arm_depth*1.36,.17,.96)
    sleeve_u=np.interp(sleeve_v,[.17,.30,.52,.82,.96],[.805,.828,.849,.856,.854])
    sleeve_u+=.020*np.sin(np.arctan2(zz,np.abs(xx)-(.20-arm_depth*math.sin(SLEEVE_SPREAD))))
    sleeve_u=np.where(xx>0,sleeve_u,1-sleeve_u)
    sleeve_mix=np.clip((np.abs(xx)-.152)/.077,0,1)
    sleeve_mix=sleeve_mix**2*(3-2*sleeve_mix)*~linen
    sample=tile[(v*(hp-1)).astype(int),(u*(w//2-1)).astype(int)]
    sleeve=tile[(sleeve_v*(hp-1)).astype(int),(sleeve_u*(w//2-1)).astype(int)]
    sample=sample*(1-sleeve_mix[:,None])+sleeve*sleeve_mix[:,None]
    # Normalize against fabric from this same decoded study. The bake is already sRGB.
    jac=tile[int(.49*hp):int(.61*hp),int(.63*w/2):int(.74*w/2)]
    shirt=tile[int(.13*hp):int(.17*hp),int(.486*w/2):int(.511*w/2)]
    ref=np.where(linen[:,None],np.median(shirt,axis=(0,1)),np.median(jac,axis=(0,1)))
    shade=np.clip(sample/np.maximum(.005,ref),.14,2.0)**.48
    out[...,:3][panel]=np.clip(out[...,:3][panel]*shade*.81,.045,1.)
    return out
