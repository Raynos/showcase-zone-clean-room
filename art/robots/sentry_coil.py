"""The Arc Field tripod's wound coil, porcelain deck and two rotating contact crowns."""
import math

from lib.kit import PI
from robots.foundry import bronze, casting, ceramic


def copper(m):
    m.fixed(0xa56843, surf='metal', metal=.69, rough=.46, texel=1.2)


def mast(m):
    casting(m)
    m.lathe([(.30,.21),(.34,.235),(.34,.275),(.28,.29),(.255,.39),
             (.215,.48),(.112,.53),(.105,1.46),(.15,1.49)],24)
    # Varnished wire between the machined rings. The facet highlights run along each turn.
    for radius, bottom, turns in ((.252,.34,9),(.166,.86,9),(.148,1.28,6)):
        copper(m)
        helix = []
        for i in range(turns*22+1):
            a = i*2*PI/22
            helix.append((radius*math.sin(a),bottom+i*.015/22,radius*math.cos(a)))
        m.tube(helix,.008,5)
        for y in (bottom-.012,bottom+turns*.015+.012):
            bronze(m)
            m.lathe([(radius-.019,y-.013),(radius+.025,y-.011),
                     (radius+.025,y+.010),(radius-.019,y+.013)],22)
    # Glazed, downward-lipped bushings cover the winding ends. Journal tracks remain clear.
    for y,r in ((.32,.36),(.502,.335),(.858,.28),(1.005,.268),(1.285,.229),(1.398,.206)):
        ceramic(m)
        m.lathe([(.092,y-.035),(r-.028,y-.022),(r-.014,y-.042),(r,y-.035),
                 (r,y-.019),(r*.84,y+.015),(r*.58,y+.05),(.095,y+.055)],24)
    bronze(m)
    m.lathe([(.112,1.43),(.153,1.455),(.151,1.495),(.107,1.51),(.103,1.565)],24)
    # Spun electrode on the upper boss, with a rolled equator and a visible fastened cap.
    m.fixed(0xb39460,surf='metal',metal=.72,rough=.38,texel=1.1)
    m.lathe([(.09,1.51),(.195,1.535),(.258,1.581),(.284,1.638),
             (.288,1.686),(.264,1.742),(.213,1.787),(.119,1.813),(.062,1.82)],28)
    casting(m)
    m.torus(.288,.010,28,6,at=(0,1.66,0))
    bronze(m)
    m.cyl(.083,.094,.038,10,at=(0,1.832,0))
    for i in range(3):
        a = i*PI*2/3 + PI/3
        sn,cs = math.sin(a),math.cos(a)
        casting(m)
        m.strut((.175*sn,1.395,.175*cs),(.281*sn,1.456,.281*cs),.038,.032,8)
        bronze(m)
        m.tube([(.27*sn,1.45,.27*cs),(.355*sn,1.52,.355*cs),
                (.373*sn,1.67,.373*cs),(.347*sn,1.775,.347*cs),
                (.291*sn,1.813,.291*cs)],.024,8,r_end=.014)
        m.sphere(.029,10,6,at=(.291*sn,1.813,.291*cs))


def crown(m,r,arms):
    # The journal and its cast spokes turn with the rim. Their bright clamp lands on the rim.
    casting(m)
    m.lathe([(.122,-.054),(.156,-.045),(.159,.019),(.144,.041),(.12,.051)],22)
    bronze(m)
    m.torus(r,.031,32,7)
    m.torus(r-.032,.012,32,6,at=(0,-.035,0))
    for i in range(arms):
        a = i*2*PI/arms
        sn,cs=math.sin(a),math.cos(a)
        casting(m)
        m.tube([(.143*sn,-.022,.143*cs),(.29*sn,-.043,.29*cs),
                ((r-.074)*sn,-.043,(r-.074)*cs),(r*sn,0,r*cs)],.023,7)
        bronze(m)
        m.box(.093,.065,.068,at=(r*sn,.003,r*cs),rot=(0,a,0),bevel=.014)
        m.darkmetal(texel=.6)
        m.cyl(.019,.019,.012,6,at=(r*sn,.040,r*cs))


def knee(m):
    # Paired webs carry the shin load down into the ankle, with a daylight slot between them.
    for side in (-1,1):
        casting(m)
        m.tube([(side*.101,.39,.642),(side*.114,.243,.713),
                (side*.09,-.30,.82),(side*.064,-.91,.921),(side*.045,-1.34,.964)],
               .046,8,r_end=.025)
        bronze(m)
        m.strut((side*.112,.397,.62),(side*.149,.397,.62),.105,.083,12)
    for y,z in ((-.27,.814),(-.84,.897)):
        casting(m)
        m.strut((-.091,y,z),(.091,y,z),.036,.036,8)
