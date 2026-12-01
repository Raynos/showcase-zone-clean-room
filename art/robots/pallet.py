"""Brasswick freight crawler. Axle, fork carriage and work-light sockets are used in combat."""
import math

from lib.kit import Model, PI
from robots.foundry import bronze, casting

TEX = 1024
BUILD = dict(ao_dist=.28, edge_dist=.025, edge_w=.006, scale=1.15, chip=1.32, grime=1.10)
CHROME = 0xafb4a9


def pin(m, x, y, z, radius, width):
    m.steel(texel=.9)
    m.cyl(radius,radius,width,12,at=(x,y,z),rot=(0,0,PI/2),bevel=radius*.09)
    for s in (-1,1):
        bronze(m)
        m.cyl(radius*.57,radius*.64,width*.09,8,at=(x+s*width*.52,y,z),rot=(0,0,PI/2))


def track(m, side):
    # Rails, continuous belt and individual track shoes. Both return runs are visible.
    x=side*.71
    m.on('truck')
    casting(m)
    m.strut((side*.39,.51,-.33),(x,.25,-.59),.11,.085,8)
    m.strut((side*.40,.46,-.73),(x,.24,-.76),.09,.073,8)
    profile=[]
    for center,start in [(-.74,PI/2),(-.29,-PI/2)]:
        for j in range(11):
            a=start+PI*j/10
            profile.append((.248+.224*math.sin(a),center+.224*math.cos(a)))
    m.rubber(texel=1.05)
    m.loft([[(x+w,y,z) for y,z in profile] for w in (-.136,.136)],smooth=False)
    for j,(y,z) in enumerate(profile):
        yy,zz=profile[(j+1)%len(profile)]
        length=math.hypot(yy-y,zz-z)
        count=max(1,round(length/.074))
        for k in range(count):
            t=(k+.5)/count
            m.darkmetal(texel=.9)
            m.box(.289,.027,length/count*.83,at=(x,y+(yy-y)*t,z+(zz-z)*t),
                  rot=(-math.atan2(yy-y,zz-z),0,0),bevel=.005)
    # A recessed side frame occludes the solid low-detail belt's end cap.
    m.panel('body2',texel=1.15)
    m.prism([(-.407,-.112),(-.313,-.169),(.322,-.169),(.426,-.05),(.386,.123),(.214,.151),(-.279,.148),(-.413,.068)],
            .035,at=(x+side*.146,.248,-.52),rot=(0,PI/2,0),bevel=.012)
    for z,r in ((-.745,.161),(-.52,.101),(-.29,.161)):
        casting(m)
        m.cyl(r,r,.042,16,at=(x+side*.172,.248,z),rot=(0,0,PI/2),bevel=.013)
        bronze(m)
        m.torus(r*.83,.011,16,5,at=(x+side*.195,.248,z),rot=(0,0,PI/2))
        pin(m,x+side*.205,.248,z,r*.36,.045)


def shoe(m, x):
    # Constant bearing surface and a drawn-down nose, forged in one length.
    m.fixed(0x8d8272,surf='metal',metal=.72,rough=.58,texel=1.5)
    m.loft([[(x+w*px,y,z) for px,y in ((-1,h),(1,h),(1,-.016),(-1,-.016))]
             for z,w,h in ((.17,.104,.13),(.36,.096,.103),(.64,.092,.091),
                           (1.19,.099,.064),(1.42,.088,.014))],smooth=False)
    casting(m)
    m.prism([(-.112,.015),(.112,.015),(.094,.225),(.04,.277),(-.076,.24)],
            .17,at=(x,0,.29),rot=(0,PI/2,0),bevel=.016)
    pin(m,x,.189,.30,.057,.235)
    m.paint('body',texel=1.15)
    m.box(.159,.013,.29,at=(x,.092,.615),rot=(.052,0,0),bevel=.003)
    casting(m)
    for z,h in ((.4,.105),(.72,.091),(1.10,.074)):
        for s in (-1,1):
            m.bolt((x+s*.061,h,z),.013,(0,1,0))


def arch_station(z,width,top,bottom):
    return [(width*x, bottom+(top-bottom)*h,z) for x,h in
            ((-.86,0),(-1,.20),(-.97,.54),(-.76,.82),(-.35,.97),
             (0,1),(.35,.97),(.76,.82),(.97,.54),(1,.20),(.86,0))]


def shell(m):
    # Four overlapping pressed plates step down from the rear counterweight to the nose.
    spans=[(-.85,-.53,.47,.52,1.08,1.12),(-.56,-.23,.51,.49,1.14,1.07),
           (-.26,.12,.485,.385,1.07,.88),(.085,.39,.37,.22,.90,.54)]
    for k,(z0,z1,w0,w1,h0,h1) in enumerate(spans):
        m.panel('body' if k in (0,2) else 'body2',texel=1.55)
        m.loft([arch_station(z0,w0*.94,h0-.045,.36),arch_station(z0+.032,w0,h0,.35),
                arch_station(z1-.037,w1,h1,.28),arch_station(z1,w1*.97,h1-.026,.30)])
        for s in (-1,1):
            casting(m)
            m.tube([(s*w0*.55,h0-.083,z0+.015),(s*w0*.57,h0-.052,z0+.075),
                    (s*w1*.55,h1-.065,z1-.025)],.017,6)
            bronze(m)
            for z,w,h in ((z0+.065,w0,h0),(z1-.063,w1,h1)):
                m.bolt((s*w*.70,h-.109,z),.021,(s*.48,.87,0))
    # Structural cheeks are open below the cowl.
    for s in (-1,1):
        casting(m)
        m.tube([(s*.20,.39,.40),(s*.41,.57,.15),(s*.50,.81,-.30),
                (s*.47,.84,-.69)],.055,8)
    for s in (-1,1):
        m.darkmetal(texel=.6)
        m.tube([(s*.43,.71,-.53),(s*.53,.62,-.16),(s*.49,.40,.09),(s*.34,.32,.27)],.024,6)
    # The sacrificial spine is a row of replaceable overlapping cast shoes. Each
    # segment follows the bonnet rake. Strap bolts and oil channels sit between plates.
    stations=[(-.83,1.104),(-.58,1.166),(-.345,1.122),(-.12,1.037),
              (.102,.919),(.258,.736),(.398,.571)]
    for i,((za,ya),(zb,yb)) in enumerate(zip(stations,stations[1:])):
        w=.126 if i<4 else .105
        casting(m)
        m.loft([[(s*w*width,y+h,z) for s,h in ((-1,0),(-.82,.028),(0,.044),(.82,.028),(1,0),(.86,-.022),(-.86,-.022))]
                for z,y,width in ((za,ya,1.03),(za+.025,ya+(yb-ya)*.1,1.05),(zb-.012,yb,.91))],smooth=False)
        for s in (-1,1):
            m.steel(texel=.7)
            m.bolt((s*w*.71,ya+(yb-ya)*.22+.035,za+(zb-za)*.22),.018,(0,1,0))
    for s in (-1,1):
        # Recessed side louvres vent the cylinder manifold, alongside tapered shoulders.
        for i in range(4):
            casting(m)
            m.box(.041,.025,.12,at=(s*(.414+i*.009),.784-i*.046,-.43),rot=(0,0,-s*.57),bevel=.005)


def make():
    m=Model('pallet')
    m.bone('truck',None,(0,0,0))
    casting(m)
    m.loft([arch_station(z,w,t,b) for z,w,t,b in
            ((-.88,.32,.67,.36),(-.73,.43,.82,.27),(-.22,.47,.77,.24),(.27,.28,.49,.20))])
    shell(m)
    for s in (-1,1):
        track(m,s)
    # The battery and its service latch remain exposed squarely to the rear.
    m.vent(texel=1.4)
    m.box(.46,.25,.095,at=(0,.56,-.872),bevel=.025)
    m.glow('glow2',emit=.9)
    m.box(.224,.036,.018,at=(0,.575,-.924),bevel=.004)
    bronze(m)
    for s in (-1,1):
        m.box(.047,.18,.025,at=(s*.197,.575,-.918),bevel=.008)

    # Hinged iron lid above the service hatch, freight case bolted to the rear deck.
    m.bone('flap','truck',(0,.70,-.87))
    m.paint('body2',texel=1.15)
    m.box(.49,.04,.10,at=(0,.006,-.035),bevel=.009)
    m.bone('tiller','truck',(0,.86,-.73))
    m.wood('woodDark',texel=1.2)
    for i in range(4):
        m.box(.091,.289,.313,at=(-.144+i*.096,.194,-.046),bevel=.006)
    casting(m)
    for s in (-1,1):
        m.box(.036,.303,.325,at=(s*.145,.194,-.046),bevel=.007)
    m.bone('eye','truck',(0,.61,.31))
    # An inset optical unit under the upper nose, with one hood and recessed glass lens.
    m.darkmetal(texel=.7)
    m.cyl(.049,.063,.095,12,at=(0,.01,.06),rot=(PI/2,0,0),bevel=.008)
    bronze(m)
    m.torus(.045,.009,14,5,at=(0,.01,.108),rot=(PI/2,0,0))
    m.glow(emit=.28)
    m.sphere(.039,12,6,at=(0,.01,.107),scale=(1,1,.30))
    m.bone('beacon','eye',(.16,.115,-.16))
    bronze(m)
    m.cyl(.026,.035,.031,8)
    m.bone('forks','truck',(0,.07,-.03))
    casting(m)
    m.strut((-.395,.16,.31),(.395,.16,.31),.079,.079,10)
    m.panel('body2',texel=.9)
    m.prism([(-.29,.06),(.29,.06),(.38,.18),(.29,.27),(-.29,.27),(-.38,.18)],
            .12,at=(0,0,.28),bevel=.016)
    for s in (-1,1):
        m.on('forks')
        shoe(m,s*.40)
        # A separate barrel and rod share a live axis. Both remain pinned to the fork carriage.
        m.bone('arm'+('L' if s>0 else 'R'),'truck',(s*.43,.79,-.22))
        casting(m)
        m.cyl(.09,.094,.27,12,at=(0,.184,0),bevel=.013)
        m.paint('body',texel=1.2)
        m.lathe([(.096,.043),(.116,.069),(.113,.102),(.087,.122),
                 (.087,.308),(.105,.322),(.105,.350),(.064,.357)],12)
        pin(m,0,0,0,.105,.174)
        m.bone('rod'+('L' if s>0 else 'R'),'truck',(s*.40,.26,.27))
        m.fixed(CHROME,surf='metal',metal=.92,rough=.31,texel=.9)
        m.cyl(.049,.049,1,12,at=(0,.50,0))
    for name,z in (('wheelsR',-.74),('wheelsF',-.29)):
        m.bone(name,'truck',(0,.248,z))
        for s in (-1,1):
            m.steel(texel=.65)
            for j in range(3):
                a=j*2*PI/3
                m.bolt((s*.949,.074*math.sin(a),.074*math.cos(a)),.018,(s,0,0))
    # Rank is legible in outline and livery; hardware follows the body which carries it.
    m.bone('opt_elite','truck',(0,0,0))
    for s in (-1,1):
        m.panel('body2',texel=1.1)
        m.prism([(-.3,-.08),(.20,-.11),(.32,-.005),(.23,.12),(-.22,.14)],.055,
                at=(s*.88,.448,-.53),rot=(0,PI/2,0),bevel=.015)
    m.bone('opt_rare','truck',(0,0,0))
    bronze(m)
    for s in (-1,1):
        m.tube([(s*.34,.82,-.72),(s*.35,1.02,-.57),(s*.32,1.01,-.24),(s*.17,.84,.12)],.018,7)
    m.bone('opt_night','truck',(0,0,0))
    for s in (-1,1):
        m.darkmetal()
        m.cyl(.046,.05,.08,9,at=(s*.53,.44,-.15),rot=(PI/2,0,0))
        m.glow(emit=.7)
        m.sphere(.036,8,4,at=(s*.53,.44,-.108),scale=(1,1,.32))
    m.thin_far(.12)
    return m
