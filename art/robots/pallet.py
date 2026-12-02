"""Brasswick freight crawler. Axle, fork carriage and work-light sockets are used in combat."""
import math

import numpy as np
from mathutils import Vector

from lib.kit import Model, PI, SLOTS, SURF
from lib.paint import smooth, vnoise
from robots.foundry import bronze, casting

TEX = 1024
BUILD = dict(ao_dist=.28, edge_dist=.025, edge_w=.006, scale=1.15, chip=1.32, grime=1.10)
CHROME = 0xafb4a9
TRACK_SHOES = 30
TRACK_RADIUS = .224
TRACK_STRAIGHT = .45


def shoe_station(distance):
    arc = PI * TRACK_RADIUS
    if distance < TRACK_STRAIGHT:
        return .248 + TRACK_RADIUS, -.74 + distance, 0.
    distance -= TRACK_STRAIGHT
    if distance < arc:
        angle = distance / TRACK_RADIUS
        return .248 + TRACK_RADIUS*math.cos(angle), -.29 + TRACK_RADIUS*math.sin(angle), angle
    distance -= arc
    if distance < TRACK_STRAIGHT:
        return .248 - TRACK_RADIUS, -.29 - distance, PI
    angle = (distance - TRACK_STRAIGHT) / TRACK_RADIUS
    return .248 - TRACK_RADIUS*math.cos(angle), -.74 - TRACK_RADIUS*math.sin(angle), PI + angle


def pin(m, x, y, z, radius, width):
    m.steel(texel=.9)
    m.cyl(radius,radius,width,12,at=(x,y,z),rot=(0,0,PI/2),bevel=radius*.09)
    for s in (-1,1):
        bronze(m)
        m.cyl(radius*.57,radius*.64,width*.09,8,at=(x+s*width*.52,y,z),rot=(0,0,PI/2))


def track(m, side):
    # Rails, continuous belt and individual track shoes. Both return runs are visible.
    x=side*.71
    bogie='bogieL' if side>0 else 'bogieR'
    m.bone(bogie,'bed')
    casting(m)
    m.strut((side*.39,.51,-.33),(x,.25,-.59),.11,.085,8)
    m.strut((side*.40,.46,-.73),(x,.24,-.76),.09,.073,8)
    profile=[]
    for center,start in [(-.74,PI/2),(-.29,-PI/2)]:
        for j in range(11):
            a=start+PI*j/10
            profile.append((.248+.224*math.sin(a),center+.224*math.cos(a)))
    m.rubber(texel=1.05)
    belt, faces = [], []
    for y,z in profile:
        axle = min(-.29, max(-.74, z))
        inner_y = .248 + (y-.248)*.88
        inner_z = axle + (z-axle)*.88
        belt.extend([(x-.136,y,z),(x+.136,y,z),(x+.136,inner_y,inner_z),(x-.136,inner_y,inner_z)])
    for i in range(len(profile)):
        a,b = 4*i,4*((i+1)%len(profile))
        for j in range(4):
            k = (j+1)%4
            faces.append((a+j,b+j,b+k,a+k))
    m.mesh(belt, faces, smooth=False)
    # Each shoe follows the chain independently around both sprockets. The
    # grouser projects through the soil and the return run clears the mudguard.
    pitch = 2 * (TRACK_STRAIGHT + PI*TRACK_RADIUS) / TRACK_SHOES
    for i in range(TRACK_SHOES):
        y,z,angle = shoe_station((i+.5)*pitch)
        m.bone('shoe%s%02d' % ('L' if side > 0 else 'R', i),bogie,(x,y,z))
        m.push(rot=(angle,0,0))
        m.fixed(0x57564d,surf='metal',metal=.60,rough=.78,texel=1)
        m.box(.286,.025,pitch*.91,bevel=.004)
        m.fixed(0x878478,surf='metal',metal=.72,rough=.61,texel=.8)
        # Raised split grousers keep an open joint between shoes. Their
        # bearing faces lie on the same pitch circle as the original chain.
        for half in (-1,1):
            m.box(.129,.014,pitch*.35,at=(half*.076,.017,half*.009),
                  rot=(0,-.095,0),bevel=0)
        m.fixed(0x504d43,surf='metal',metal=.68,rough=.69,texel=1)
        m.cyl(.017,.017,.047,7,at=(side*.137,0,pitch*.39),rot=(0,0,PI/2))
        m.pop()
    m.on(bogie)
    # The folded keeper rail sits behind the wheels, below the track's return run.
    # A narrow rail leaves daylight around the reduction hubs.
    casting(m)
    m.prism([(-.37,-.05),(-.25,-.09),(.29,-.084),(.39,.038),(.34,.071),(-.30,.076)],
            .038,at=(x+side*.146,.256,-.52),rot=(0,PI/2,0),bevel=.009)
    m.strut((x+side*.169,.30,-.73),(x+side*.168,.386,-.40),.032,.044,8)
    m.strut((x+side*.169,.386,-.40),(x+side*.169,.279,-.28),.044,.032,8)
    pin(m,x+side*.181,.386,-.40,.044,.064)
    m.fixed(0x575a53,surf='metal',metal=.71,rough=.67)
    m.cyl(.092,.096,.07,12,at=(x+side*.164,.229,-.52),rot=(0,0,PI/2),bevel=.008)
    pin(m,x+side*.183,.229,-.52,.039,.07)


def drive_wheel(m, side, driven):
    # The keyed sprocket and dished idler turn on their real axle bones.
    x=side*.803
    m.push(at=(x,0,0),rot=(0,0,-side*PI/2),scale=(1.29,1,1.29))
    m.fixed(0x55594f,surf='metal',metal=.73,rough=.59)
    m.lathe([(.141,0),(.16,.007),(.162,.031),(.15,.041),(.123,.041),
             (.117,.021),(.084,.015),(.065,.042),(.055,.053)],18)
    if driven:
        # Teeth enter the chain, leaving the outer lip exposed.
        for j in range(9):
            a=j*2*PI/9
            m.box(.044,.040,.043,at=(.159*math.cos(a),.009,.159*math.sin(a)),
                  rot=(0,-a,0),bevel=.006)
    bronze(m)
    m.torus(.142,.007,18,4,at=(0,.041,0))
    m.fixed(0x878373,surf='metal',metal=.76,rough=.59)
    m.cyl(.051,.058,.032,8,at=(0,.056,0),bevel=.005)
    for j in range(5):
        a=j*2*PI/5
        # Webs carry rim load into the hub; their lit edges describe rotation.
        m.strut((.056*math.cos(a),.041,.056*math.sin(a)),
                (.122*math.cos(a+.17),.035,.122*math.sin(a+.17)),.017,.010,5,lod=1)
        m.bolt((.088*math.cos(a+.46),.029,.088*math.sin(a+.46)),.011,(0,1,0))
    m.pop()


def pressed_sections(m, rings):
    # These right/left mirrored concave sections lie in ascending Z planes.
    # The surface winding is known; asking the modeller to infer "inside"
    # independently on each sliver of a folded sheet can invert its lit face.
    first=rings[0]
    n=len(first)
    area=sum(first[i][0]*first[(i+1)%n][1]-first[(i+1)%n][0]*first[i][1] for i in range(n))
    if area<0:
        rings=[row[::-1] for row in rings]
    faces=[tuple(reversed(range(n)))]
    for k in range(len(rings)-1):
        for i in range(n):
            j=(i+1)%n
            faces.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    m.mesh([point for row in rings for point in row],faces,smooth=False,recalc=False)


def shoe(m, x):
    # One folded U-section around a through-slot for the fork's load roller.
    # Each station gives the outside width, inner opening and top bearing height.
    stations=((.19,.101,0,.130),(.31,.102,0,.142),(.39,.099,0,.115),
              (.65,.092,0,.084),(.733,.094,.043,.083),(.77,.096,.055,.084),
              (.927,.092,.055,.078),(.97,.089,.039,.071),(1.01,.089,0,.064),
              (1.21,.09,0,.047),(1.365,.084,0,.023),(1.43,.074,0,.002))
    for side in (-1,1):
        m.fixed(0x787b71,surf='metal',metal=.72,rough=.63,texel=1.55)
        rings=[]
        for z,w,gap,h in stations:
            bevel=min(.015,(h+.025)*.33)
            # Slightly truncate the center-facing bevel where the two halves meet.
            inner_bevel=min(gap,.007)
            cross=((gap,-.019),(w-.009,-.025),(w,-.008),(w,h-bevel),
                   (w-bevel,h),(gap+inner_bevel,h),(gap,h-inner_bevel-.001))
            rings.append([(x+side*px,y,z) for px,y in cross])
        pressed_sections(m,rings)
    m.fixed(0x5c5547,surf='metal',metal=.64,rough=.67)
    m.cyl(.075,.075,.099,12,at=(x,.004,.848),rot=(0,0,PI/2),bevel=.009)
    m.fixed(0x8e9083,surf='metal',metal=.79,rough=.48)
    m.strut((x-.10,.011,.848),(x+.10,.011,.848),.021,.021,8)
    # Forged heel and keyed pivot support the carriage.
    casting(m)
    m.prism([(-.112,.016),(.122,.016),(.103,.195),(.051,.268),(-.063,.248),(-.116,.143)],
            .17,at=(x,0,.29),rot=(0,PI/2,0),bevel=.016)
    pin(m,x,.189,.30,.057,.235)
    for side in (-1,1):
        m.mat(slot='body',surf='paint',metal=.35,rough=.66,emit=0,texel=1.25)
        m.prism([(-.120,.008),(.164,.009),(.098,.053),(-.072,.117),(-.12,.096)],
                .018,at=(x+side*.096,.070,.394),rot=(0,-PI/2,0),bevel=.003)
        m.darkmetal()
        m.bolt((x+side*.107,.140,.335),.016,(side,0,0))


def arch_station(z,width,top,bottom):
    return [(width*x, bottom+(top-bottom)*h,z) for x,h in
            ((-.86,0),(-1,.20),(-.97,.54),(-.76,.82),(-.35,.97),
             (0,1),(.35,.97),(.76,.82),(.97,.54),(1,.20),(.86,0))]


def shell(m):
    # Four overlapping pressed plates step down from the rear counterweight to the nose.
    spans=[(-.85,-.53,.47,.52,1.08,1.12),(-.56,-.23,.51,.49,1.14,1.07),
           (-.26,.12,.485,.385,1.07,.88),(.085,.39,.37,.22,.90,.54)]
    def skirt(z,w,h,hem,side,flare):
        # This half-shell is hollow. The folded edge ends above the ram and the
        # split down the bonnet opens onto the center spine and its mounting frame.
        return [(side*w*u,hem+(h-hem)*v,z) for u,v in
                ((.19,.991),(.35,1),(.62,.92),(.84,.71),(flare,.45),
                 (flare+.015,.08),(flare-.003,0),(flare-.065,.065),
                 (flare-.06,.43),(.79,.68),(.59,.865),(.34,.94),(.19,.93))]
    for k,(z0,z1,w0,w1,h0,h1) in enumerate(spans):
        for s in (-1,1):
            # Folded enamel over an iron return flange. The cutouts get deeper
            # toward the fork bearing; looking through exposes the linkage below.
            mat='body2' if k==0 else 'body'
            m.mat(slot=mat,surf='panel',metal=.34,rough=.72,emit=0,texel=1.8)
            low0=[.59,.69,.62,.48][k]
            low1=[.66,.64,.51,.40][k]
            pressed_sections(m,[skirt(z0,w0*.98,h0-.035,low0+.035,s,.95),
                    skirt(z0+.025,w0,h0,low0,s,.99),
                    skirt(z1-.070,w1,h1,low1,s,1.01),
                    skirt(z1,w1*.97,h1-.017,low1+.065,s,.91)])
            bronze(m)
            for z,w,h,low in ((z0+.06,w0,h0,low0),(z1-.086,w1,h1,low1)):
                m.bolt((s*w*.72,low+(h-low)*.836,z),.019,(s*.48,.87,0))
    # Structural cheeks are open below the cowl.
    for s in (-1,1):
        casting(m)
        m.tube([(s*.20,.39,.40),(s*.41,.57,.15),(s*.50,.81,-.30),
                (s*.47,.84,-.69)],.055,8)
    # Twin rolled bridge plates pick up the nose and the engine carrier. The opening
    # between them exposes the cross shafts; the lifting eye can pass around either rail.
    crown=[(-.86,1.09,.22),(-.76,1.28,.186),(-.58,1.36,.166),(-.33,1.33,.153),
           (-.08,1.20,.146),(.13,1.025,.14),(.29,.83,.13),(.41,.71,.12)]
    for s in (-1,1):
        rings=[]
        for z,h,offset in crown:
            rings.append([(s*(offset+x),h+y,z) for x,y in
                          ((-.041,-.057),(.041,-.057),(.054,-.045),(.054,.029),
                           (.041,.043),(-.041,.043),(-.054,.029),(-.054,-.044))])
        m.fixed(0x655f54,surf='metal',metal=.72,rough=.61,texel=1.3)
        m.loft(rings,smooth=False)
        for z,h,offset in crown[1:-1]:
            m.steel(texel=.9)
            m.bolt((s*offset,h+.042,z),.025,(0,1,0))
    for z,h,offset in (crown[1],crown[3],crown[5]):
        casting(m)
        m.strut((-offset,h-.016,z),(offset,h-.016,z),.031,.031,10)
    # Segmented shields arch over each clevis. Their hollow returns leave the
    # cylinder, hose pair and the edge of the track visible from the fork end.
    for side in (-1,1):
        for z0,z1,cap in ((-.68,-.43,1.12),(-.39,-.12,1.04)):
            rings=[]
            for z,rise,width in ((z0,.93,.94),(z0+.034,1,1),(z1-.029,1,1),(z1,.90,.93)):
                rings.append([(side*(.405+x*width),cap+y*rise,z) for x,y in
                              ((-.164,-.083),(-.136,.001),(-.075,.062),(.018,.078),
                               (.115,.048),(.184,-.039),(.194,-.144),(.173,-.168),
                               (.151,-.150),(.151,-.062),(.092,.012),(.015,.042),
                               (-.056,.031),(-.113,-.015),(-.134,-.095))])
            m.panel('body',texel=1.65)
            pressed_sections(m,rings)
            for x in (-.083,.107):
                bronze(m)
                m.bolt((side*(.405+x),cap+.050,(z0+z1)*.5),.022,(side*x,1,0))
    for s in (-1,1):
        # Recessed side louvres vent the cylinder manifold, alongside tapered shoulders.
        for i in range(4):
            casting(m)
            m.box(.041,.025,.12,at=(s*(.414+i*.009),.784-i*.046,-.43),rot=(0,0,-s*.57),bevel=.005)



def post(rgba, gb, cover):
    # Atlas-space wear follows the stamped part in all poses and at both LODs.
    # The panel station boundaries are real overlapping hems; their uphill side
    # retains dirt while the exposed outward corner loses paint under load.
    pos=gb['pos']
    x,y,z=pos.transpose(2,0,1)
    nx,ny,_=gb['nor'].transpose(2,0,1)
    surf,slot=(np.rint(gb['ids'][...,i]).astype(int) for i in range(2))
    enamel=(surf==SURF['panel']) & np.isin(slot,[SLOTS.index('body'),SLOTS.index('body2')])
    hood=enamel & (y>.40) & (np.abs(x)<.57) & (z>-.87) & (z<.40)
    grain=vnoise(pos,(43,32,41),12)
    speck=vnoise(pos,(118,72,64),39)
    rub=vnoise(pos,(69,18,8),17)
    seam=np.min(np.stack([abs(z-end) for end in (-.53,-.23,.12,.386)]),axis=0)
    contact=(1-smooth(.004,.065,seam))*(.58+.50*np.abs(nx)) + .48*smooth(.66,.96,abs(nx))
    chip=hood*smooth(.61,.77,contact*(.54*grain+.46*rub)+.32*speck)
    # Chipped enamel reveals neutral metal through the same alpha-as-coverage
    # convention as the shared painter. Preserve baked contact shadows.
    ao=.45+.55*np.minimum(gb['ao'][...,0],gb['ao'][...,1]*.5+.5)
    # Folded stock is thinner than the shared bevel probe. On such panels
    # its inside-AO test describes sheet thickness, not missing paint.
    # Recover enamel across the field and wear it only along real load paths.
    guard=(surf==SURF['paint']) & (abs(x)>.55) & (y>.35) & (z<-.10)
    heel=(surf==SURF['paint']) & (abs(x)>.40) & (y<.28) & (z>.18)
    sheet=hood | guard | heel
    broad=vnoise(pos,(7,4,7),11)
    old_chip=sheet*(1-rgba[...,3])
    pigment=(.84+.09*broad+.055*grain-.07*(1-ny))*ao
    rgba[...,:3]=rgba[...,:3]*(1-old_chip[...,None])+pigment[...,None]*old_chip[...,None]
    rim_rub=smooth(.61,.76,grain*.62+rub*.38+.12*abs(nx))
    chip=np.maximum(chip,(guard | heel)*rim_rub)
    bare=(.38+.16*grain+.07*speck)*ao
    rgba[...,:3]=rgba[...,:3]*(1-chip[...,None]) + bare[...,None]*np.array([1.04,1.015,.94])*chip[...,None]
    rgba[...,3]=np.where(sheet,1-.96*chip,rgba[...,3])
    # Paired worn inventory marks stamped across the crown of the second plate.
    ax=np.abs(x)
    stamp=(smooth(.173,.18,ax)*(1-smooth(.276,.283,ax))*smooth(.73,.9,ny)*
           ((abs(z+.423)<.014)|(abs(z+.475)<.009))*hood*
           smooth(.19,.59,grain*.65+speck*.35)*(1-chip))
    rgba[...,:3]=rgba[...,:3]*(1-stamp[...,None]) + np.array([.78,.755,.67])*ao[...,None]*stamp[...,None]
    rgba[...,3]*=1-stamp*.91
    # The fork nose and two longitudinal load paths stay rubbed bright. Scale
    # sits between those tracks, especially at the heel where the load stops.
    lateral=abs(abs(x)-.4)
    fork=(surf==SURF['metal']) & (z>.32) & (z<1.405) & (y<.22) & (lateral<.108) & (ny>.60)
    face=(smooth(.042,.082,lateral)*.62 + smooth(.92,1.38,z)*.53 + rub*.34)
    abrasion=fork*smooth(.42,.95,face)*(.55+.35*speck)
    steel=(.56+.12*rub+.06*speck)*ao
    rgba[...,:3]=rgba[...,:3]*(1-abrasion[...,None])+steel[...,None]*np.array([1.015,1.005,.961])*abrasion[...,None]
    # Old ochre diagonal bars survive beside the bearing strips. The central
    # roller slot has no painted bridge, and the polished toe is almost bare.
    phase=np.mod(z*4.45 + x*3.2,.999)
    bars=smooth(.16,.20,phase)*(1-smooth(.61,.65,phase))
    retained=(smooth(.17,.65,grain*.6+speck*.4) * (1-.76*smooth(.055,.081,lateral))
              * (1-.86*smooth(1.23,1.40,z)))
    marking=(fork*bars*retained*.84)[...,None]
    rgba[...,:3]=rgba[...,:3]*(1-marking)+np.array([.74,.51,.21])*ao[...,None]*marking
    return rgba

def hydraulic_circuit(m, side, arm):
    """A double-acting ram, with an external steel return line and two
    rubber jumpers between its moving ports and the chassis distributor."""
    pivot=np.array((side*.43,.79,-.22)); mount=np.array((side*.40,.259,.27))
    axis=Vector(mount-pivot).normalized()
    # Author the tubing in the machine's lowered pose. The animator carries
    # seven stations around each service loop as the barrel swings.
    rotation=np.array(Vector((0,1,0)).rotation_difference(axis).to_matrix())
    outward=np.array((side,0.,0.))
    m.on('truck')
    casting(m)
    m.prism([(-.115,-.062),(.103,-.062),(.127,-.028),(.104,.077),(-.084,.082),(-.115,.045)],
            .097,at=(side*.476,.714,-.509),rot=(0,PI/2,0),bevel=.011)
    for dz in (-.078,.074):
        m.steel(texel=.9)
        m.bolt((side*.528,.714,-.509+dz),r=.014,axis=outward)
    m.on(arm)
    casting(m)
    m.box(.084,.132,.123,at=(side*.095,.123,-.012),bevel=.014)
    # One port feeds the cap. The second returns along a bent hard line from
    # the rod-end gland. Two fittings retain the pipe at the moving barrel.
    m.steel(texel=1.0)
    m.tube([(side*.104,.146,-.028),(side*.124,.179,-.043),
            (side*.124,.295,-.043),(side*.100,.318,-.026)],.009,7)
    m.strut((side*.075,.318,-.026),(side*.106,.318,-.026),.018,.018,6)
    for j in range(2):
        y=.7445-j*.061
        start=np.array((side*.560,y,-.5565+j*.095))
        port=np.array((side*.168,.092+j*.060,-.042+j*.060))
        end=pivot+rotation@port
        m.on('truck')
        bronze(m)
        m.strut(start-outward*.043,start-outward*.015,.027,.025,6)
        m.steel(texel=1)
        m.strut(start-outward*.018,start+outward*.010,.023,.020,10)
        m.on(arm)
        bronze(m)
        m.strut(port-outward*.045,port-outward*.016,.027,.025,6)
        m.steel(texel=1)
        m.strut(port-outward*.018,port+outward*.010,.023,.020,10)
        # Stagger the distributor ports fore and aft, matching the cap and
        # return ports as the ram swings up past the horizontal.
        bow=.2475-.045*j
        a=start+outward*bow
        b=end+(rotation@outward)*bow
        radius=.0145-j*.0011
        verts=[]; faces=[]; weights=[]
        names=[('hoseL' if side>0 else 'hoseR')+str(j)+'_'+str(i) for i in range(7)]
        rings=13; segments=8
        for i in range(rings):
            t=i/(rings-1); v=1-t
            centre=v**3*start+3*v*v*t*a+3*v*t*t*b+t**3*end
            tangent=3*(v*v*(a-start)+2*t*v*(b-a)+t*t*(end-b))
            tangent/=np.linalg.norm(tangent)
            across=np.cross(tangent,(0.,1.,0.)); across/=np.linalg.norm(across)
            around=np.cross(tangent,across)
            if i%2==0: m.bone(names[i//2],'truck',tuple(centre))
            previous=i//2
            influence=[(names[previous],1.)] if i%2==0 else [(names[previous],.5),(names[previous+1],.5)]
            for k in range(segments):
                angle=2*PI*k/segments
                point=centre+radius*(across*math.cos(angle)+around*math.sin(angle))
                verts.append(tuple(point))
                weights.append(influence)
                if i:
                    last=(i-1)*segments; n=(k+1)%segments
                    faces.append((last+k,last+n,last+n+segments,last+k+segments))
        m.on('truck')
        m.fixed(0x4c4941 if j==0 else 0x393a35,surf='rubber',metal=.05,rough=.78,texel=1.5)
        ids=m.mesh(verts,faces,smooth=True,recalc=False)
        if m.weights is None: m.weights={}
        m.weights.update(zip(ids,weights))

def counterweight(m):
    """Iron leaves sit on a carrier fixed to the chassis above the rear lamp."""
    m.on('truck')
    for side in (-1,1):
        casting(m)
        # A gusset transfers the bending load into each longitudinal frame rail.
        cheek=[(-.704,.614),(-.723,.774),(-.845,.843),(-1.087,.843),
               (-1.073,.781),(-.898,.713),(-.835,.616)]
        m.prism([(-z,y) for z,y in cheek],.071,at=(side*.256,0,0),
                rot=(0,PI/2,0),bevel=.011)
    # The recess gives a hook access to the towing eye in the carrier.
    footprint=[(-.259,-1.094),(-.101,-1.094),(-.075,-1.071),(-.066,-1.022),
               (.066,-1.022),(.075,-1.071),(.101,-1.094),(.259,-1.094),(.332,-1.048),(.344,-.917),
               (.277,-.857),(-.277,-.857),(-.344,-.917),(-.332,-1.048)]
    def casting_leaf(y,h,scale,colour):
        m.fixed(colour,surf='metal',metal=.72,rough=.56,texel=1.5)
        rings=[]
        for dy,f in [(0,.971),(.014,1),(h-.014,1),(h,.963)]:
            rings.append([(x*scale*f,y+dy,-.977+(z+.977)*scale*f) for x,z in footprint])
        m.loft(rings,smooth=False)
    casting_leaf(.838,.065,1.07,0x3c4340)
    for i,tone in enumerate((0x4c5352,0x515756,0x555a57)):
        casting_leaf(.903+i*.103,.103,1-.044*i,tone)
    casting(m)
    m.strut((-.082,.966,-1.041),(.082,.966,-1.041),.016,.016,10)
    # Two through-studs clamp the leaves together. The washers bear directly
    # on the top casting; hex nuts leave a short length of thread exposed.
    for side in (-1,1):
        x=side*.198
        casting(m)
        m.cyl(.036,.036,.009,12,at=(x,1.216,-.977))
        m.steel(texel=.8)
        m.cyl(.024,.026,.025,6,at=(x,1.232,-.977),bevel=.002)
        m.cyl(.014,.014,.030,10,at=(x,1.237,-.977))

    # The short valve lever pivots in a fork on the rear rail, beside the
    # counterweight. Only this lever moves under load.
    casting(m)
    for x in (.347,.401):
        m.prism([(-.048,-.095),(.056,-.084),(.054,.032),(.010,.057),(-.037,.041)],.022,
                at=(x,.844,-.869),rot=(0,PI/2,0),bevel=.005)
    pin(m,.373,.844,-.869,.029,.091)
    m.bone('tiller','truck',(.373,.844,-.869))
    m.steel(texel=.8)
    m.strut((0,0,0),(.025,.177,-.028),.015,.012,8)
    m.strut((.025,.177,-.028),(.034,.211,-.051),.011,.010,8)
    m.rubber(texel=.85)
    m.strut((.032,.205,-.048),(.044,.265,-.092),.021,.016,8)


def make():
    m=Model('pallet')
    m.bone('bed')
    # Cross-axle through the oscillating side frames.
    casting(m)
    m.strut((-.64,.322,-.515),(.64,.322,-.515),.094,.094,10)
    m.bone('truck','bed')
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

    # Hinged inspection lid opens above the removable battery.
    m.bone('flap','truck',(0,.70,-.87))
    m.paint('body2',texel=1.15)
    m.box(.49,.04,.10,at=(0,.006,-.035),bevel=.009)
    counterweight(m)
    m.bone('eye','truck',(0,.61,.31))
    # An inset optical unit under the upper nose, with one hood and recessed glass lens.
    casting(m)
    m.cyl(.109,.117,.12,14,at=(0,.019,.060),rot=(PI/2,0,0),bevel=.009)
    bronze(m)
    m.torus(.078,.013,14,5,at=(0,.019,.126),rot=(PI/2,0,0))
    m.fixed(0x334b48,surf='glass',metal=.38,rough=.24,texel=.9)
    m.sphere(.071,14,6,at=(0,.019,.122),scale=(1,1,.36))
    m.glow(emit=.74)
    m.sphere(.040,10,5,at=(0,.020,.143),scale=(1,1,.32))
    m.on('truck')
    # Two cheeks flank the optic. Their bolted brow covers a recessed front
    # panel and leaves the lower fork carriage and the field of view clear.
    for side in (-1,1):
        casting(m)
        m.prism([(-.055,-.103),(.041,-.091),(.097,.062),(.056,.112),(-.04,.096)],
                .079,at=(side*.112,.62,.364),rot=(0,side*.14,side*.13),bevel=.011)
    m.panel('body',texel=1.5)
    m.loft([[(x*w,h+dy,z) for x,dy in ((-1,-.045),(-.75,.024),(0,.044),(.75,.024),
                                           (1,-.045),(.93,-.069),(.66,-.009),(0,.011),
                                           (-.66,-.009),(-.93,-.069))]
            for z,h,w in ((.325,.793,.147),(.393,.780,.182),(.474,.744,.167))],smooth=False)
    m.panel('body2',texel=1.3)
    m.prism([(-.136,-.10),(.136,-.10),(.158,.06),(.129,.093),(-.129,.093),(-.158,.06)],
            .043,at=(0,.422,.397),rot=(-.12,0,0),bevel=.012)
    for x in (-.114,.114):
        bronze(m)
        m.bolt((x,.471,.424),.019,(0,0,1))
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
        hydraulic_circuit(m,s,'arm'+('L' if s>0 else 'R'))
        m.bone('rod'+('L' if s>0 else 'R'),'truck',(s*.40,.26,.27))
        m.fixed(CHROME,surf='metal',metal=.92,rough=.31,texel=.9)
        m.cyl(.049,.049,1,12,at=(0,.50,0))
        # Two lower telescoping reach guides resist side load on the lifting rams.
        # Their rear pins are fixed to the crossmember; their clevises travel with the tines.
        side='L' if s>0 else 'R'
        m.on('truck')
        casting(m)
        m.box(.13,.21,.18,at=(s*.245,.30,-.365),bevel=.016)
        m.bone('guide'+side,'truck',(s*.245,.313,-.327))
        m.darkmetal(texel=1.15)
        m.box(.092,.38,.109,at=(0,.19,0),bevel=.010)
        m.paint('body2',texel=.9)
        m.box(.111,.056,.128,at=(0,.35,0),bevel=.009)
        m.bone('slide'+side,'truck',(s*.245,.21,.24))
        m.steel(texel=1.1)
        m.box(.065,1,.079,at=(0,.5,0),bevel=.004)
        m.on('forks')
        casting(m)
        m.box(.105,.113,.13,at=(s*.245,.144,.247),bevel=.008)
        pin(m,s*.245,.140,.27,.041,.135)
    for name,z in (('sprocket',-.74),('idler',-.29)):
        for s in (-1,1):
            m.bone(name+('L' if s>0 else 'R'),'bogieL' if s>0 else 'bogieR',(0,.248,z))
            drive_wheel(m,s,name=='sprocket')
    # Rank is legible in outline and livery; hardware follows the body which carries it.
    for s in (-1,1):
        side='L' if s>0 else 'R'
        m.bone('opt_elite_'+side,'bogie'+side)
        # Bent walking-board over the chain: adequate clearance for the upper
        # run, flared return over the idler, open below for servicing both hubs.
        m.mat(slot='body2',surf='paint',metal=.41,rough=.68,emit=0,texel=1.15)
        pressed_sections(m,[[(s*(.71+w*u),top-drop,z) for u,drop in
                             ((-.95,.022),(-.91,0),(.73,0),(1,.028),(1,.078),
                              (.95,.083),(.92,.039),(.70,.015),(-.89,.016))]
                            for z,top,w in ((-.92,.408,.14),(-.79,.519,.158),
                                            (-.69,.534,.168),(-.365,.534,.166),
                                            (-.226,.506,.15),(-.15,.419,.136))])
        for z in (-.735,-.345):
            casting(m)
            m.strut((s*.856,.385,z),(s*.837,.511,z),.018,.023,6)
            m.steel()
            m.bolt((s*.840,.502,z),.016,(s,0,0))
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
