"""Unit 7's shift clock, inspection glass and pneumatic whistle."""
import math

from lib.kit import PI
from robots import foundry


def deadline_clock(m):
    cy, cz = 1.02, .475
    m.push(at=(0, cy, cz))
    # Three ears bolt the clock through the curved jacket into its carrier.
    for a in (0, 2*PI/3, 4*PI/3):
        x, y = .335*math.sin(a), .335*math.cos(a)
        foundry.casting(m)
        m.cyl(.079, .079, .094, 10, at=(x, y, -.008), rot=(PI/2, 0, 0))
        foundry.bronze(m)
        m.bolt((x, y, .046), .034, (0, 0, 1))
    foundry.casting(m)
    m.lathe([(.24, -.09), (.334, -.057), (.353, -.012), (.352, .079),
             (.336, .119), (.277, .130), (.266, .10)], 32, rot=(PI/2, 0, 0))
    foundry.bronze(m)
    m.lathe([(.312, .094), (.330, .109), (.325, .131), (.282, .143),
             (.267, .129), (.268, .11)], 32, rot=(PI/2, 0, 0), cap=False)
    m.fixed(0xcbbd96, surf='paint', metal=.12, rough=.50, texel=.8)
    m.cyl(.272, .272, .014, 32, at=(0, 0, .117), rot=(PI/2, 0, 0))
    for i in range(13):
        a = math.radians(-132 + i*22)
        x, y = math.sin(a), math.cos(a)
        m.fixed(0x98482e if i >= 10 else 0x292d28, surf='paint', rough=.63)
        m.strut((x*.245, y*.245, .128),
                (x*(.176 if i%3 == 0 else .205), y*(.176 if i%3 == 0 else .205), .128),
                .012 if i%3 == 0 else .008, .009, 5)
    # An enamel semaphore flips to its red face when the deadline expires.
    foundry.casting(m)
    m.box(.153, .080, .014, at=(0, -.138, .132), bevel=.012)
    m.pop()
    m.bone('overtimeFlag', 'torso', (0, cy-.138, cz+.146))
    m.fixed(0x475044, surf='paint', rough=.48)
    m.box(.125, .055, .022, bevel=.007)
    m.fixed(0xb95531, surf='paint', rough=.43, emit=.10)
    m.box(.117, .048, .008, at=(0, 0, -.013), bevel=.004)
    m.bone('deadlineHand', 'torso', (0, cy, cz+.152))
    m.fixed(0x352c24, surf='metal', metal=.68, rough=.38)
    m.prism([(-.027, -.057), (.025, -.057), (.026, .111), (.011, .222),
             (-.010, .235), (-.024, .110)], .015, bevel=.004)
    m.fixed(0xbd6138, surf='paint', rough=.45)
    m.box(.019, .100, .007, at=(0, .152, .012), bevel=.003)
    foundry.bronze(m)
    m.cyl(.039, .041, .021, 14, at=(0, 0, .018), rot=(PI/2, 0, 0))
    m.on('torso')


def visor(m):
    # A bronze bridge and rim hold a smoked convex inspection lens under the hat.
    foundry.casting(m)
    m.prism([(-.374,.477),(-.265,.534),(.258,.534),(.376,.469),
             (.331,.313),(.205,.287),(-.201,.287),(-.333,.321)], .112,
            at=(0,0,.303), bevel=.027)
    foundry.bronze(m)
    m.prism([(-.344,.46),(-.252,.495),(.25,.495),(.344,.46),
             (.308,.335),(.207,.321),(-.215,.321),(-.312,.345)], .052,
            at=(0,0,.362), bevel=.016)
    for side in (-1, 1):
        m.push(at=(side*.149,.402,.398), rot=(-.10,side*.15,side*.018))
        m.fixed(0x343f39,surf='glass',rough=.20,metal=.34)
        m.box(.307,.142,.062, bevel=.037, seg=2)
        m.fixed(0x696b48,surf='glass',rough=.16,metal=.27,emit=.055)
        m.prism([(-.124,.033),(.120,.036),(.118,.011),(-.123,-.007)],.012,
                at=(0,0,.031),bevel=.003)
        m.fixed(0xa8a382,surf='glass',rough=.14,metal=.30,emit=.16)
        m.box(.083,.014,.008,at=(-side*.084,.022,.041),bevel=.004)
        m.pop()


def whistle(m):
    # A spun resonator, dark throat and cut labium at the ray-tested mouth.
    # The cheek bracket carries the load while the jaw works below the beak.
    m.push(at=(0,.13,.415))
    foundry.casting(m)
    m.box(.194,.102,.178,at=(0,0,.022),bevel=.023)
    foundry.bronze(m)
    m.lathe([(.068,0),(.080,.038),(.076,.097),(.103,.151),(.144,.192),
             (.154,.221),(.147,.242),(.116,.242),(.097,.225),(.070,.161)],
            20,rot=(PI/2,0,0),cap=False)
    m.fixed(0x302820,surf='dark',rough=.79)
    m.cyl(.074,.074,.013,16,at=(0,0,.16),rot=(PI/2,0,0))
    m.fixed(0xc29c61,surf='metal',metal=.71,rough=.40)
    m.strut((-.093,-.028,.219),(.093,-.028,.219),.023,.023,6)
    for side in (-1,1):
        foundry.casting(m)
        m.strut((side*.155,-.045,-.098),(side*.085,-.047,.102),.027,.033,8)
        foundry.bronze(m)
        m.bolt((side*.099,-.048,.094),.029,(side,0,0))
    m.pop()
