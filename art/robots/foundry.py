"""Bone-local foundry fittings. All pieces bake into the existing rig's skinned draw."""
import math

from lib.kit import PI


def bronze(m):
    m.fixed(0xa28a60, surf='metal', metal=0.72, rough=0.54, texel=1.0)


def ceramic(m):
    m.fixed(0xd2c6ab, surf='paint', metal=0.08, rough=0.37, texel=0.8)


def casting(m):
    m.fixed(0x424744, surf='metal', metal=0.64, rough=0.68, texel=1.1)


def oval_housing(m, stations, n=12):
    """Oval sections (longitudinal z, width radius, rise radius, centre height)."""
    m.loft([[(w*math.cos(i*2*PI/n), y+h*math.sin(i*2*PI/n), z)
             for i in range(n)] for z,w,h,y in stations])


def mite(m):
    # Three overlapping beetle-shaped armour courses track the jaw hinge.
    # The centre ridge takes impact while the timber crate still shows below.
    m.on('lid')
    for z,w,h in ((0.10,0.31,0.15),(0.24,0.335,0.175),(0.39,0.32,0.15)):
        m.paint('body2',texel=1.25)
        oval_housing(m, [(z-.12,w*.68,h*.64,.064),(z-.052,w,h,.068),
                         (z+.07,w*.95,h*.79,.067),(z+.115,w*.85,h*.48,.065)])
    bronze(m)
    m.tube([(0,.185,.026),(0,.227,.14),(0,.253,.215),(0,.23,.32),(0,.18,.48)],.017,6)
    for side in (-1,1):
        m.on('chassis')
        # Curved two-stage mandibles with replaceable chisel tips.
        casting(m)
        m.tube([(side*.21,-.02,.18),(side*.32,-.045,.265),
                (side*.34,-.035,.398),(side*.292,.012,.463)],.042,7)
        m.steel()
        m.strut((side*.296,.003,.454),(side*.22,.064,.505),.047,.005,6)
        m.on('lid')
        bronze(m)
        for z in (.13,.28,.42):
            m.bolt((side*.27,.143,z),.018,(side*.5,.86,0))


def drone(m):
    m.on('body')
    # A surveyor's goniometer. A graduated arc with open spokes rises above the rotors.
    r=.30
    bronze(m)
    pts=[(r*math.cos(i*PI/16),.205+r*math.sin(i*PI/16),-.065) for i in range(17)]
    m.tube(pts,.021,6)
    for i in (2,5,8,11,14):
        x,y,z=pts[i]
        m.strut((x*.28,.205+(y-.205)*.28,z),(x,y,z),.008,.012,5)
    casting(m)
    m.cyl(.078,.078,.13,10,at=(0,.21,-.065),rot=(PI/2,0,0))
    for sx in (-1,1):
        for sz in (-1,1):
            # Spun duct lip around each propeller, open at both ends.
            m.paint('body2',texel=.9)
            m.lathe([(.253,.051),(.269,.061),(.274,.093),(.266,.118),
                     (.251,.123),(.248,.104),(.249,.06)],16,
                    at=(sx*.52,0,sz*.52),cap=False)
    m.on('bob')
    bronze(m)
    for i in range(4):
        a=i*PI/2
        pts=[(math.cos(a)*r,y,math.sin(a)*r) for r,y in ((.038,-.76),(.125,-.85),(.12,-.93),(.035,-1.065))]
        m.tube(pts,.009,5)


def welder(m):
    # A split leather apron rides over the hip hinge, including its copper rivets.
    m.on('hips')
    for side in (-1,1):
        m.fixed(0x645041,surf='leather',rough=.87,texel=1.5)
        m.prism([(-.155,.035),(.156,.035),(.178,-.37),(.05,-.50),(-.15,-.43)],
                .042,at=(side*.162,.05,.318),rot=(-.13,side*.12,side*.075),bevel=.008)
        bronze(m)
        m.bolt((side*.208,.062,.35),.022,(0,0,1))
    m.on('head')
    # The brow folds over the old hinge; temple guards flare down either side of the visor.
    casting(m)
    oval_housing(m,[(-.26,.11,.065,.355),(-.14,.245,.103,.355),
                    (.04,.272,.105,.358),(.20,.253,.074,.358),(.286,.233,.025,.357)])
    for s in (-1,1):
        m.paint('body2',texel=1.1)
        m.prism([(-.095,.24),(.072,.24),(.105,.075),(.047,-.11),(-.073,-.055)],
                .048,at=(s*.226,.026,.134),rot=(0,s*.96,0),bevel=.012)


def riveter(m):
    # Sloped cheeks and their diagonal stiffeners protect the recoil carriage.
    m.on('turret')
    for s in (-1,1):
        m.paint('body2',texel=1.35)
        m.prism([(-.37,-.25),(.32,-.22),(.42,.065),(.18,.28),(-.28,.26)],
                .08,at=(s*.815,.37,.005),rot=(0,s*PI/2,s*.10),bevel=.022)
        bronze(m)
        m.strut((s*.86,.19,-.29),(s*.84,.53,.22),.018,.022,6)
        for z in (-.22,.20):
            m.bolt((s*.862,.21,z),.029,(s,0,0))
    m.on('barrel')
    casting(m)
    for s in (-1,1):
        m.strut((s*.105,.074,.20),(s*.115,.08,.70),.034,.024,8)
    bronze(m)
    for z in (.44,.69):
        m.torus(.133,.014,14,5,at=(0,0,z),rot=(PI/2,0,0))


def sentry(m):
    # Telegraph station lightning horns: paired insulated feeds split around the field coil.
    m.on('mast')
    for s in (-1,1):
        casting(m)
        m.tube([(s*.29,.15,-.13),(s*.46,.35,-.15),(s*.51,.52,-.15)],.053,8)
        ceramic(m)
        m.lathe([(.052,.48),(.077,.51),(.10,.54),(.058,.57),(.058,.60),
                 (.1,.615),(.105,.635),(.057,.662),(.057,.685),(.095,.704),
                 (.097,.725),(.048,.75),(.04,.78)],12,at=(s*.51,0,-.15))
        bronze(m)
        m.tube([(s*.51,.75,-.15),(s*.53,.96,-.145),(s*.62,1.11,-.125),
                (s*.56,1.25,-.108),(s*.45,1.32,-.09)],.026,7)
        m.sphere(.048,8,5,at=(s*.45,1.32,-.09))


def warden(m):
    # Armoured gothic door hood around the lock. Open centre leaves the moving dial clear.
    m.on('torso')
    for s in (-1,1):
        casting(m)
        m.tube([(s*.71,.61,.38),(s*.75,1.10,.39),(s*.63,1.51,.40),
                (s*.33,1.76,.45),(0,1.91,.47)],.081,8)
        bronze(m)
        m.tube([(s*.70,.72,.44),(s*.695,1.12,.455),(s*.576,1.47,.463),
                (s*.30,1.70,.50),(0,1.85,.526)],.021,6)
        m.steel()
        m.strut((s*.68,1.08,.405),(s*.94,1.46,.16),.069,.10,8)
    bronze(m)
    m.prism([(-.105,.025),(0,.18),(.105,.025),(0,-.11)],.10,at=(0,1.86,.49),bevel=.012)


def foreman(m):
    # The overseer issues orders through two spun announcement bells. Their dark bores
    # stay visible from the yard floor. Each pipe returns to the pack under the mantle.
    m.on('torso')
    for s in (-1,1):
        casting(m)
        m.tube([(s*.43,.67,-.35),(s*.67,1.06,-.43),(s*.76,1.46,-.44)],.087,9)
        m.push(at=(s*.76,1.42,-.43),rot=(.51,0,-s*.26))
        bronze(m)
        m.lathe([(.065,0),(.081,.15),(.115,.26),(.205,.4),(.254,.45),
                 (.263,.475),(.244,.49),(.218,.467),(.16,.397)],16,cap=False)
        casting(m)
        m.lathe([(.162,.398),(.095,.28),(.045,.19)],16)
        m.pop()


def titan(m):
    # Twin blast-furnace uptakes run behind the shoulders. The asymmetric chimney
    # heights give the assembled boss a recognizable outline from the far gate.
    m.on('chest')
    for side,h in ((-1,7.17),(1,7.55)):
        x,z=side*2.26,-1.60
        m.paint('body2',texel=1.4)
        m.lathe([(.56,1.20),(.65,1.64),(.60,2.62),(.46,3.25),(.44,h-.65),
                 (.55,h-.58),(.55,h-.43),(.45,h-.38),(.45,h),(.34,h+.03),(.34,h-.30)],
                14,at=(x,0,z),cap=False)
        casting(m)
        m.cyl(.343,.343,.03,14,at=(x,h-.28,z))
        for y in (2.15,3.12,h-.73):
            bronze(m)
            m.torus(.61 if y==2.15 else .465,.055,14,5,at=(x,y,z))
        casting(m)
        m.strut((x,3.14,z),(side*3.25,3.35,-.27),.105,.14,8)
    # Low forged brow framing the eye slots on the detached head.
    m.on('head')
    m.paint('body2',texel=1.2)
    oval_housing(m,[(-1.09,1.19,.26,2.16),(-.37,1.50,.29,2.18),(.80,1.53,.24,2.17),
                    (1.39,1.38,.12,2.08),(1.51,1.11,.062,2.04)])
