"""Worn shop press castings, feed wheel and rangefinder of the two-legged Riveter."""
import math

from lib.kit import PI
from robots.foundry import bronze, casting


def shell(m):
    # Rounded shoulders between the two bolted cheek frames. The top land carries the feed bowl.
    m.panel('body',texel=1.25)
    rings = []
    for z,w,bottom,top in [(-.47,.39,.14,.44),(-.40,.52,.079,.55),(-.14,.594,.057,.644),
                           (.18,.553,.075,.619),(.335,.46,.13,.53),(.42,.32,.18,.402)]:
        rings.append([(w*.73,bottom,z),(w,bottom+.09,z),(w*.96,top-.14,z),(w*.67,top,z),
                      (-w*.67,top,z),(-w*.96,top-.14,z),(-w,bottom+.09,z),(-w*.73,bottom,z)])
    m.loft(rings,smooth=False)
    # An open yoke embraces the sliding carriage. Its cheeks run continuously back to the journals.
    for side in (-1,1):
        x=side*.64
        casting(m)
        m.tube([(side*.31,.13,.43),(side*.45,.11,.33),(x,.15,.11),
                (x,.247,-.267),(side*.535,.32,-.364)],.105,9)
        m.strut((side*.44,.34,-.02),(side*.817,.34,-.02),.189,.18,20)
        m.mat(slot='wood',surf='paint',metal=.40,rough=.61,texel=1.4)
        # Each ribbed cheek is a convex casting with a raised perimeter and central inspection cap.
        m.prism([(-.40,-.19),(-.30,-.285),(.28,-.251),(.419,-.104),(.33,.157),
                 (.14,.254),(-.26,.231),(-.408,.074)],.12,
                at=(side*.761,.358,-.014),rot=(0,side*PI/2,0),bevel=.033)
        bronze(m)
        m.cyl(.15,.163,.030,24,at=(side*.830,.34,-.02),rot=(0,0,PI/2))
        casting(m)
        m.cyl(.121,.13,.035,18,at=(side*.853,.34,-.02),rot=(0,0,PI/2))
        for y,z in ((.245,-.298),(.245,.288),(.482,-.226),(.468,.225)):
            m.bolt((side*.822,y,z),.023,(side,0,0))
        # A removable pressing bridges the top of the cheek and the load-bearing shell.
        # Its lower flange sits in the fold of the hull, with its bolts below the brow.
        m.mat(slot='wood',surf='paint',metal=.42,rough=.66,texel=1.4)
        rows=[(-.256,.492,.562,.611),(-.195,.532,.549,.635),(.123,.516,.538,.627),
              (.248,.447,.532,.585)]
        plates=[]
        for zz,xx,yy,h in rows:
            plates.append([(side*.272,h+.012,zz),(side*xx,yy+.018,zz),
                           (side*(xx+.02),yy-.011,zz),(side*.273,h-.013,zz)])
        m.loft(plates,smooth=False)
        for zz in (-.151,.063):
            m.darkmetal(texel=.7)
            m.strut((side*.329,.619,zz),(side*.494,.56,zz),.014,.014,8)
        bronze(m)
        m.bolt((side*.457,.58,.17),.018,(side*.38,.92,0))
        # The slotted cooling bank shows dark recesses between separate cast fins.
        for k in range(5):
            m.darkmetal(texel=.88)
            m.box(.16,.041,.27,at=(x,.227+k*.063,-.143),rot=(-.12,0,0),bevel=.009)
    casting(m)
    m.lathe([(.188,-.068),(.245,-.034),(.256,-.008),(.229,.036),(.178,.04)],24,
            at=(0,.30,.453),rot=(PI/2,0,0))


def feed_bowl(m):
    x,z=.12,-.14
    casting(m)
    m.lathe([(.172,.50),(.196,.53),(.201,.60),(.254,.675),(.328,.779),(.332,.80),
             (.302,.8),(.249,.737),(.138,.636)],24,at=(x,0,z),cap=False)
    m.mat(slot='wood',surf='paint',metal=.36,rough=.65,texel=1.18)
    m.lathe([(.304,.765),(.338,.786),(.34,.819),(.329,.838),(.308,.839)],24,at=(x,0,z),cap=False)
    for k in range(6):
        a=k*PI/3;sn,cs=math.sin(a),math.cos(a)
        bronze(m)
        m.strut((x+.19*sn,.568,z+.19*cs),(x+.324*sn,.79,z+.324*cs),.018,.03,7)


def indexing_drum(m):
    # The band is visible between the pressed upper and lower flanges at the DRUM target.
    m.darkmetal(texel=.85)
    m.lathe([(.226,-.132),(.294,-.113),(.297,-.089),(.279,-.076),(.278,.087),
             (.295,.093),(.302,.119),(.288,.132),(.108,.132)],24)
    m.mat(slot='wood',surf='paint',metal=.34,rough=.60,texel=1.15)
    m.lathe([(.277,-.066),(.284,-.06),(.284,.078),(.278,.083)],24,cap=False)
    bronze(m)
    m.torus(.279,.008,24,6,at=(0,.063,0))
    for i in range(12):
        a=i*PI/6;sn,cs=math.sin(a),math.cos(a)
        m.darkmetal(texel=.46)
        m.box(.043,.061,.013,at=(sn*.284,.004,cs*.284),rot=(0,a,0),bevel=.005)
        if i%2==0:
            m.steel(texel=.5)
            m.cyl(.030,.028,.015,8,at=(sn*.211,.137,cs*.211))
    casting(m)
    m.cyl(.096,.11,.036,10,at=(0,.147,0))
    bronze(m)
    m.cyl(.054,.061,.028,6,at=(0,.174,0))


def rangefinder(m):
    casting(m)
    m.lathe([(.075,-.154),(.079,-.113),(.052,-.09),(.053,-.014)],14)
    m.lathe([(.084,-.116),(.115,-.09),(.126,-.018),(.129,.078),(.117,.112)],
            18,rot=(PI/2,0,0))
    bronze(m)
    m.lathe([(.114,.084),(.130,.092),(.129,.116),(.110,.124),(.087,.124)],
            24,rot=(PI/2,0,0),cap=False)
    # Smoke-blue stepped optic inside a bronze bezel; the live amber tell sits on its rim.
    m.fixed(0x31484b,surf='glass',rough=.23,metal=.29,texel=1.2)
    m.sphere(.09,20,9,at=(0,0,.115),scale=(1,1,.34))
    m.fixed(0x52645e,surf='glass',rough=.20,metal=.32,texel=.8)
    m.torus(.062,.0035,20,5,at=(0,0,.136),rot=(PI/2,0,0))
    m.glow(emit=.76,texel=.8)
    for side in (-1,1):
        m.cyl(.013,.013,.009,8,at=(side*.10,.038,.126),rot=(PI/2,0,0))
    # Canted sun hood leaves the rangefinder's lens exposed at the front.
    m.mat(slot='wood',surf='paint',metal=.38,rough=.62,texel=1.1)
    for side in (-1,1):
        m.tube([(side*.119,.004,-.095),(side*.120,.085,-.061),
                (side*.085,.133,.005),(side*.078,.132,.158)],.021,8)
    m.box(.161,.024,.225,at=(0,.137,.054),rot=(-.055,0,0),bevel=.011)
