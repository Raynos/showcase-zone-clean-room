"""Pim's five fittings for Rook's field coat, in purchase order."""
import math

from people import base as B


def build(m):
    def fitting(tier, parent):
        name = 'opt_plate%d_%s' % (tier, parent)
        m.bone(name, parent, (0, 0, 0))
        m.on(name)

    # Two halves clasp at either flank. The lining begins over the ribs.
    # Only its lower turned edge and the shallow iron flutes stand off the coat.
    for tier, joint, low, high in [(1, 'spine', 1.046, 1.109), (2, 'spine', 1.105, 1.177),
                                    (3, 'chest', 1.170, 1.335)]:
        fitting(tier, joint)
        origin = m.bone_pos(joint).y
        for flank in (1, -1):
            def shell(t, station):
                # t runs from left to right over either the breast or the back.
                a = t*1.49
                waist = B.sm(1.05, 1.18, high)
                dip = (.014 + .028*waist)*(1 - abs(t)**.85)
                # Arm cutaway and split neck at the head of the breastplate.
                cut = (.059*abs(t)**2 + .019*math.cos(a*2.6)) if tier == 3 else 0
                y = low + station*(high - low) - dip*(1 - .5*station) - cut*station
                r = next(i for i in range(1,len(B.TORSO)) if B.TORSO[i][0]>=min(y,1.3))
                a0, a1 = B.TORSO[r-1], B.TORSO[r]
                w = a0[1] + (a1[1] - a0[1])*min(1,(y-a0[0])/(a1[0]-a0[0]))
                x = math.sin(a)*w
                z = B.chest_z(y,x,back=flank<0)
                edge = .009*math.exp(-((station-.12)/.085)**2)
                flute = .016*max(0,1-abs(t)*3.2) + .006*math.cos(4*a + .45*station)**4
                return (x+.009*math.sin(a),y-origin,z + flank*(.007 + edge + flute)*math.cos(a))

            rows = [[shell(i/12, t) for i in range(-12,13)] for t in (0,.11,.22,.63,1)]
            m.fixed((0x697271,0x606967,0x79827c)[tier-1], surf='metal', metal=.68, rough=.46, texel=1.5)
            B.grid(m, rows, (0, (low + high)/2-origin, 0))
            m.fixed(0x87765b, surf='metal', metal=.64, rough=.56, texel=1.2)
            m.tube(rows[0], .0035, seg=5)
            for t in (-.76, .76):
                x,y,z=shell(t,.58)
                m.bolt((x,y,z),.0042,(math.sin(t*1.49),0,flank*math.cos(t*1.49)))
            # At each side the breast and back attach to the same short buff-leather tab.
            if flank == 1:
                B.leather(m, 'leather', 1.15)
                for side in (-1,1):
                    strap=[]
                    for h in (.38,.69):
                        front=shell(side,h)
                        strap.append([(front[0],front[1],front[2]),
                                      (front[0]+side*.004,front[1],0),
                                      (front[0],front[1],-front[2])])
                    B.grid(m,strap,(0,(low+high)/2-origin,0))

    # The last two fittings cover the outside of the thigh. Each shell is held
    # by a leather strap running round the trousers under the coat. Split the
    # upper and lower courses so the knee remains free when the player crouches.
    for side, k in B.SIDES:
        for tier, low, high in [(4,-.253,-.144),(5,-.329,-.245)]:
            fitting(tier, 'thigh_'+side)
            mid = (high + low)*.5
            # Match each strap to the taper of the trouser leg. The shell
            # curves around the front, between the open fronts of the coat.
            radius = .104 if tier == 4 else .096
            B.leather(m,'leather',1.1)
            m.loft([B.ell(mid+d,radius+.005,(radius+.005)*1.05,cz=.004,seg=24) for d in (-.011,.011)],
                   close_start=False,close_end=False)
            def lame(t,h):
                a = .18 + 1.21*t
                bottom = low + .032*abs(t)**1.7
                top = high - .012*(1-t)**2
                y = bottom + (top-bottom)*h
                # The upper rolled edge and convex median sit proud of the
                # side tabs. The tabs land on the buff-leather strap.
                roll = .004*math.exp(-((h-.12)/.11)**2)
                r = radius + .004 + .005*(1.-t*t) + roll + .003*h
                return (k*r*math.sin(a), y, .004+(r*1.05+.008*(1.-abs(t)))*math.cos(a))
            rows=[[lame(j/12,h) for j in range(-12,13)] for h in (0,.11,.36,.67,1)]
            m.fixed(0x69716d if tier==4 else 0x58625e,surf='metal',metal=.73,rough=.48,texel=1.6)
            B.grid(m,rows,(0,mid,0))
            m.fixed(0x938068,surf='metal',metal=.65,rough=.52,texel=1.2)
            m.tube(rows[0],.0028,seg=5)
            for t in (-.83,.83):
                a=.18+t*1.21
                m.bolt(lame(t,.48),.0042,(k*math.sin(a),0,math.cos(a)))
