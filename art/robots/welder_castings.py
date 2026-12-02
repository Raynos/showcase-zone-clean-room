"""Pressure jacket, bottle carrier and hinged face shield of the Slagworks welder."""
import math

from lib.kit import PI
from robots.foundry import bronze, casting


def bottle_rack(m):
    # Bottles rest in sockets carried by two stays from the back of the jacket.
    for side, dye in ((-1,'bottom'), (1,'top')):
        x, z = side*.165, -.36
        casting(m)
        m.strut((side*.19,.27,-.08),(x,.31,z),.044,.037,8)
        m.lathe([(.115,.27),(.144,.29),(.144,.35),(.133,.36)],18,at=(x,0,z))
        m.paint(dye, texel=1.35)
        m.lathe([(.085,.307),(.122,.323),(.136,.374),(.136,.97),
                 (.128,1.015),(.10,1.058),(.059,1.084),(.041,1.10)],20,at=(x,0,z))
        for height in (.48,.83):
            m.darkmetal(texel=.85)
            m.lathe([(.137,height-.023),(.144,height-.019),(.144,height+.019),(.137,height+.023)],20,at=(x,0,z),cap=False)
            m.strut((x,height,z+.12),(side*.20,height,-.15),.036,.036,8)
        bronze(m)
        m.lathe([(.044,1.09),(.043,1.12),(.032,1.13),(.033,1.17),(.019,1.18)],12,at=(x,0,z))
        m.torus(.057,.008,16,6,at=(x,1.178,z))
        for k in range(3):
            a=k*2*PI/3
            m.strut((x,1.177,z),(x+.054*math.cos(a),1.177,z+.054*math.sin(a)),.007,.007,6)
        m.strut((x,1.137,z),(x+side*.078,1.137,z),.019,.026,8)
        # Tucked against the bottles, a curved loop takes up movement at the regulator.
        m.rubber(texel=.8)
        m.tube([(x+side*.076,1.137,z),(x+side*.126,1.124,z+.015),
                (x+side*.158,1.06,z+.045),(x+side*.17,.94,z+.072),
                (x+side*.176,.823,z+.12),(side*.43,.733,-.095)],.019,8)
    # The protective hoop bolts to the cage. Its top stands above the valve stems.
    casting(m)
    m.tube([(-.315,.83,-.35),(-.322,1.135,-.37),(-.283,1.225,-.37),
            (-.18,1.262,-.37),(.18,1.262,-.37),(.283,1.225,-.37),
            (.322,1.135,-.37),(.315,.83,-.35)],.022,8)


def pressure_jacket(m):
    # Iron compressor body sits behind the opened V of its protective jacket.
    casting(m)
    m.lathe([(.156,.24),(.235,.29),(.265,.39),(.264,.78),(.24,.84),(.172,.884)],
            18,at=(0,0,-.012),scale=(1.16,1,.92))
    for height in (.32,.405,.49,.576,.663,.75,.819):
        m.lathe([(.254,height-.013),(.294,height-.009),(.30,height+.007),(.259,height+.014)],
                18,at=(0,0,-.012),scale=(1.16,1,.92),cap=False)
    # Each front casting turns around the flanks towards the bottle rack.
    for sign in (-1,1):
        stations=[(.30,.072,.21),(.37,.10,.29),(.52,.155,.36),
                  (.69,.137,.385),(.795,.078,.405),(.86,.055,.359)]
        rows=[]
        for y,cut,w in stations:
            rows.append([(sign*cut,y,.275), (sign*(cut+.048),y+.012,.314),
                         (sign*(w-.036),y,.212),(sign*w,y,-.028),
                         (sign*(w-.058),y,-.192)])
        m.paint('body',texel=1.55)
        outer=[p for row in rows for p in row]
        inner=[(x*.947,y,z*.94) for x,y,z in outer]
        n=len(outer); faces=[]
        for j in range(len(rows)-1):
            for i in range(4):
                k=j*5+i
                faces.extend([(k,k+1,k+6,k+5),(n+k+5,n+k+6,n+k+1,n+k)])
        perimeter=[*range(5),*(5*j+4 for j in range(1,len(rows))),
                   *(n-1-i for i in range(1,5)),*(5*j for j in range(len(rows)-2,0,-1))]
        for k,h in zip(perimeter,perimeter[1:]+perimeter[:1]):
            faces.append((k,h,h+n,k+n))
        m.mesh(outer+inner,faces,smooth=False)
        bronze(m)
        m.tube([row[0] for row in rows],.009,7)
        for j in (1,4):
            x,y,z=rows[j][1]
            m.bolt((x,y,z+.003),.013,(0,0,1))
        # A shouldered journal carries the arm. Two concentric lips hold the bearing.
        casting(m)
        m.lathe([(.144,-.087),(.182,-.06),(.198,-.01),(.197,.04),(.169,.075),
                 (.145,.092)],20,at=(sign*.455,.72,.03),rot=(0,0,-sign*PI/2))
        bronze(m)
        m.cyl(.092,.101,.035,16,at=(sign*.546,.72,.03),rot=(0,0,PI/2))
    # A relief valve lies between the neck and the pressure case.
    bronze(m)
    m.strut((.02,.68,.203),(.006,.78,.264),.027,.030,8)
    m.cyl(.070,.071,.039,18,at=(0,.774,.278),rot=(PI/2,0,0))
    m.fixed(0xd7c7a4,surf='flat',rough=.70,texel=1.3)
    m.cyl(.057,.057,.005,18,at=(0,.774,.300),rot=(PI/2,0,0))
    casting(m)
    m.strut((0,.773,.306),(-.033,.802,.306),.0045,.0028,5,lod=1)
    for k in range(7):
        a=(-.74+k*.245)*PI
        m.strut((.042*math.sin(a),.774+.042*math.cos(a),.305),
                (.052*math.sin(a),.774+.052*math.cos(a),.305),.0025,.0025,4,lod=1)
    bottle_rack(m)


def hood(m):
    """Spun cheeks and a flared chin around a cut viewing aperture."""
    casting(m)
    m.lathe([(.073,-.041),(.11,-.026),(.128,.012),(.118,.068),(.088,.095)],
            16,at=(0,0,-.025))
    # The plate is stamped from a continuous curved blank, with an actual aperture.
    # The baker gets its inner face, return lips and the four cut edges as well.
    widths=[.105,.173,.207,.229,.234,.226,.199,.141]
    heights=[-.116,-.068,.052,.139,.228,.295,.365,.405]
    depths=[.137,.191,.217,.242,.244,.228,.166,.072]
    angles=[-1.58,-1.31,-1.02,-.70,-.35,0,.35,.70,1.02,1.31,1.58]
    points=[]
    for y,w,z in zip(heights,widths,depths):
        for a in angles:
            points.append((w*math.sin(a), y+.013*(1-math.cos(a)), z*math.cos(a)-.014))
    n=len(points); cols=len(angles)
    inner=[(.953*x,y,z-.012*max(.2,math.cos(angles[i%cols]))) for i,(x,y,z) in enumerate(points)]
    faces=[]; open_edges={}
    for j in range(len(heights)-1):
        for i in range(cols-1):
            if j==3 and 3<=i<7: continue
            k=j*cols+i
            face=(k,k+1,k+1+cols,k+cols)
            faces.extend([face,tuple(v+n for v in reversed(face))])
            for a,b in zip(face,face[1:]+face[:1]):
                key=tuple(sorted((a,b)))
                if key in open_edges: del open_edges[key]
                else: open_edges[key]=(a,b)
    for a,b in open_edges.values(): faces.append((a,b,b+n,a+n))
    m.paint('body2',texel=1.5)
    m.mesh(points+inner,faces)
    # Leaded glass in a black gasket. The rim and reflection belong to the pane.
    edge=[points[3*cols+i] for i in range(3,8)]+[points[4*cols+i] for i in range(7,2,-1)]
    m.darkmetal(texel=1.3)
    m.tube(edge+[edge[0]],.013,7)
    m.fixed(0x455d54,surf='glass',rough=.16,metal=.28,texel=1.7)
    pane=[(x,y,z-.009) for x,y,z in edge]
    m.mesh(pane,[(i,i+1,8-i,9-i) for i in range(4)],recalc=False)
    bronze(m)
    m.tube([points[5*cols+i] for i in range(1,cols-1)],.009,7)
    for sign in (-1,1):
        casting(m)
        m.cyl(.048,.051,.066,14,at=(sign*.223,.235,-.008),rot=(0,0,PI/2))
        bronze(m)
        m.bolt((sign*.262,.235,-.008),.023,(sign,0,0))
    # Rolled perimeter stiffens the chin without disguising it as a box.
    casting(m)
    m.tube(points[:cols],.0085,6)


def lance(m):
    # A split-cast palm carries the copper elbow and the removable ceramic nose.
    casting(m)
    m.lathe([(.114,.115),(.122,.145),(.112,.32),(.092,.376),(.079,.44)],
            16,at=(0,-.453,.047),rot=(PI/2+.13,0,0))
    bronze(m)
    m.lathe([(.074,.0),(.084,.026),(.083,.053),(.059,.072),(.053,.145),
             (.045,.22),(.057,.247),(.056,.272),(.042,.28)],
            14,at=(0,-.50,.468),rot=(PI/2+.12,0,0))
    m.fixed(0xcbb493,surf='paint',metal=.04,rough=.5,texel=1.3)
    m.lathe([(.043,0),(.053,.014),(.048,.045),(.033,.107),(.027,.121),
             (.016,.121),(.018,.089)],16,at=(0,-.532,.737),rot=(PI/2+.06,0,0),cap=False)
    m.paint('body2',texel=1.15)
    m.tube([(-.085,-.4,.16),(-.12,-.36,.24),(-.12,-.371,.39),
            (-.082,-.439,.48)],.013,7)
