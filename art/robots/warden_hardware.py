"""Cast shutters, a strongroom lock and the Warden's detachable armoured door."""
import math

from lib.kit import PI

FACE = (PI / 2, 0, 0)


def casting(m):
    m.fixed(0x514c42, surf='metal', metal=.63, rough=.69, texel=1.25)


def machined(m):
    m.fixed(0xab9875, surf='metal', metal=.76, rough=.46, texel=.9)


def section(w, h, clip, z):
    return [(x,y,z) for x,y in [(-w+clip,-h),(w-clip,-h),(w,-h+clip),(w,h-clip),
                                (w-clip,h),(-w+clip,h),(-w,h-clip),(-w,-h+clip)]]


def shoulder(m, side):
    """Louvred heat exchanger and its lifting bail above the shoulder trunnion."""
    m.push(at=(side*1.03,1.59,-.015),rot=(-.20,0,-side*.16))
    casting(m)
    m.loft([section(.38,.22,.095,-.45),section(.49,.30,.12,-.28),
            section(.47,.30,.10,.32),section(.39,.23,.065,.49)],smooth=False)
    m.paint('body',texel=1.45)
    m.loft([section(.41,.24,.08,-.43),section(.48,.30,.09,-.31),
            section(.465,.295,.08,.32),section(.406,.256,.06,.485)],smooth=False)
    m.fixed(0x312e27,surf='metal',metal=.52,rough=.82)
    m.prism([(-.285,-.125),(.285,-.125),(.285,.11),(.23,.145),(-.285,.145)],.032,
            at=(0,-.016,.492),bevel=.012)
    casting(m)
    for y in (-.090,-.029,.032,.093):
        m.box(.53,.024,.054,at=(0,y-.012,.508),rot=(-.20,0,0),bevel=.003)
    machined(m)
    for x in (-.343,.343):
        for y in (-.155,.158):
            m.bolt((x,y,.499),r=.033)
    m.tube([(-.16,.271,-.18),(-.16,.352,-.18),(-.10,.382,-.18),
            (.10,.382,-.18),(.16,.352,-.18),(.16,.271,-.18)],.027,8)
    m.pop()


def lock_surround(m, z):
    """The four overlapping sectors carry the lock case into the chest frame."""
    for quarter in range(4):
        cast=[]
        for i in range(7):
            a=PI/4+quarter*PI/2+.027+i*(PI/2-.054)/6
            cast.append((.636*math.cos(a),.636*math.sin(a)))
        for i in range(6,-1,-1):
            a=PI/4+quarter*PI/2+.027+i*(PI/2-.054)/6
            cast.append((.457*math.cos(a),.457*math.sin(a)))
        m.fixed(0x807d70 if quarter%2 else 0x958e7c,surf='panel',metal=.55,rough=.61,texel=1.38)
        m.prism(cast,.143,at=(0,.98,z-.054),bevel=.012)
        for da in (.14,PI/2-.14):
            a=PI/4+quarter*PI/2+da
            casting(m)
            m.bolt((.547*math.cos(a),.98+.547*math.sin(a),z+.026),r=.035)


def sight_glass(m):
    """An amber bullseye with a ground rim, a recessed lamp and a raised guard."""
    casting(m)
    m.lathe([(.35,.033),(.389,.047),(.369,.085),(.331,.103)],32,rot=FACE)
    machined(m)
    m.torus(.318,.016,32,6,at=(0,0,.101),rot=FACE)
    # Convex optical rings share their rims. Their increasing depth and graded
    # absorption retain the lamp's amber edge under the room's exposure.
    rings=[(.315,.092),(.293,.119),(.247,.142),(.185,.162),(.115,.177),(.061,.185),(.001,.189)]
    colors=[0x563b26,0x9a622c,0xca8434,0xe7a34c,0xffcc78,0xffe1a3]
    for i,(a,b) in enumerate(zip(rings,rings[1:])):
        m.fixed(colors[i],surf='glass',rough=.18,metal=.21,emit=.05+i*.094,texel=.75)
        m.lathe([a,b],32,rot=FACE,cap=False)
    m.fixed(0xf4d198,surf='glass',rough=.13,metal=.32,emit=.30)
    arc=[(.258*math.cos(a),.258*math.sin(a),.141) for a in [1.63,1.80,1.98,2.16,2.33]]
    m.tube(arc,.011,6)
    casting(m)
    for i in range(6):
        a=i*PI/3+PI/6
        def at(r,z):
            return (r*math.cos(a),r*math.sin(a),z)
        m.tube([at(.357,.085),at(.295,.144),at(.205,.185),at(.090,.210)],.022,7,r_end=.012)
    machined(m)
    m.torus(.083,.014,20,6,at=(0,0,.208),rot=FACE)


def shield(m, parent, center):
    """Bolted wear plate over a slotted steel carrier. The carrier outlasts the facing."""
    m.push(at=center)
    for s in (-1,1):
        casting(m)
        m.box(.16,1.31,.17,at=(s*.375,.00,0),bevel=.025)
        for y in (-.48,.49):
            m.strut((s*.375,y,0),(0,.035,.035),.048,.070,7)
        m.box(.89,.115,.175,at=(0,s*.58,0),bevel=.016)
    casting(m)
    m.cyl(.247,.249,.19,20,at=(0,.055,.046),rot=FACE,bevel=.018)
    m.fixed(0x413b32,surf='glass',rough=.27,metal=.30,texel=1)
    m.sphere(.175,20,7,at=(0,.055,.135),scale=(1,1,.26))
    for a in (0,PI/3,2*PI/3):
        m.darkmetal()
        m.box(.31,.021,.025,at=(0,.055,.174),rot=(0,0,a),bevel=.003)
    m.pop()
    m.bone('shieldFace',parent,center)
    m.apart=['shieldFace']
    outline=[(-.50,-.695),(.48,-.695),(.56,-.61),(.56,.54),(.47,.658),
             (-.46,.658),(-.555,.56),(-.555,-.59)]
    casting(m)
    m.prism(outline,.123,at=(0,0,.071),bevel=.022)
    m.paint('body',texel=1.80)
    m.prism([(x*.974,y*.968) for x,y in outline],.068,at=(0,0,.137),bevel=.017)
    m.stripe(color=0xcaa357,texel=.85)
    m.box(1.015,.126,.131,at=(0,-.609,.144),bevel=.017)
    for x in (-.432,.432):
        for y in (-.452,.521):
            casting(m)
            m.cyl(.058,.062,.034,10,at=(x,y,.174),rot=FACE)
            machined(m)
            m.bolt((x,y,.198),r=.044)
    casting(m)
    m.lathe([(.266,.17),(.258,.202),(.240,.245),(.195,.260)],24,at=(0,.058,0),rot=FACE)
    machined(m)
    m.torus(.187,.018,24,6,at=(0,.058,.252),rot=FACE)
    m.fixed(0x6a481f,surf='glass',rough=.21,metal=.30,emit=.09)
    m.sphere(.156,22,8,at=(0,.058,.239),scale=(1,1,.28))
    m.fixed(0xf1ad50,surf='glass',rough=.16,metal=.18,emit=.47)
    m.sphere(.087,16,7,at=(0,.058,.272),scale=(1,1,.21))


def fractured_glass(m):
    """Four remaining smoked fragments expose the lamp when the shield blows."""
    m.bone('fracture','dial')
    for start,end,inner in ((.12,1.44,.13),(1.53,2.84,.16),(3.09,4.17,.11),(4.49,6.06,.15)):
        outer=.296
        pts=[(outer*math.cos(a),outer*math.sin(a),.126) for a in
             (start,start+(end-start)*.25,start+(end-start)*.50,start+(end-start)*.75,end)]
        pts.extend([(inner*math.cos(end-.13),inner*math.sin(end-.13),.187),
                    (.082*math.cos((start+end)*.5),.082*math.sin((start+end)*.5),.191),
                    (inner*math.cos(start+.11),inner*math.sin(start+.11),.187)])
        m.fixed(0x546466,surf='glass',metal=.51,rough=.25,emit=.08,texel=.8)
        m.mesh(pts,[(0,1,6),(1,2,6),(2,3,6),(3,4,5),(3,5,6),(0,6,7)],smooth=False)
        m.fixed(0xc2c6aa,surf='glass',metal=.53,rough=.18,emit=.34)
        m.tube([pts[4],pts[5],pts[6]],.008,5)
