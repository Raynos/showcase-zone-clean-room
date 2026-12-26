"""Personal tools on the working cast. All are part of the shared skin."""
from math import sin, cos, pi
from people import base as B
from people.guild_workwear import surface


def brass(m):
    m.fixed(0xc89450, surf='metal', metal=.72, rough=.42, texel=1.55, lod=1)


def dial(m, radius):
    # Recess the enamel, then seat the short needle inside the rolled lip.
    brass(m)
    m.push(rot=(pi/2, 0, 0), scale=radius)
    m.lathe([(.83,-.24),(1,-.11),(1,.13),(.91,.23),(.80,.23),(.77,.10)],16)
    m.fixed(0x244049, surf='paint', metal=.28, rough=.31)
    m.cyl(.79,.79,.07,16,at=(0,.132,0))
    m.fixed(0xf0d6a1, surf='paint', rough=.47)
    for i in range(-3,4):
        a = i*.64
        m.box(.06,.04,.18,at=(.64*sin(a),.18,-.64*cos(a)),rot=(0,-a,0),bevel=0)
    brass(m)
    m.tube([(-.16,.2,.12),(.52,.2,-.36)],.075,r_end=.024,seg=5)
    m.cyl(.105,.105,.08,7,at=(0,.21,0))
    m.pop()


def build(m, opt):
    # Ines's cross-body strap supports her pressure gauge and a roll of plans.
    opt(m, 'ines', 'chest')
    B.leather(m).mat(lod=1)
    for back in (False, True):
        B.strap(m, [(.127-.292*t,.209-.348*t) for t in (0,.18,.35,.5,.75,1)],.044,.028,back)
    m.push(at=(.068,.142,surface(.142,.068,clearance=.04)), rot=(-.17,.14,0))
    dial(m,.044)
    m.pop()
    m.push(at=(-.03,.066,-.192),rot=(0,0,-.68))
    B.leather(m).mat(lod=0)
    m.cyl(.061,.058,.59,9)
    brass(m)
    for y in (-.28,-.13,.12,.28):
        m.cyl(.064,.064,.018,10,at=(0,y,0))
    m.fixed(0xe2cb99,surf='cloth',metal=0,rough=.87)
    for x,z,h in ((-.026,0,.10),(.016,.022,.15),(.018,-.025,.074)):
        m.cyl(.021,.021,h,9,at=(x,.28+h/2,z),cap=False)
    m.pop()

    # A miniature of the tower's movement, worn on Pim's left gauntlet.
    opt(m, 'pim', 'armF_L')
    B.leather(m).mat(lod=1)
    m.cyl(.076,.09,.102,12,at=(0,-.169,0))
    m.push(at=(-.084,-.17,0),rot=(0,-pi/2,0))
    dial(m,.053)
    m.pop()
    brass(m)
    for y,r in ((-.125,.093),(-.213,.081)):
        m.cyl(r,r,.011,12,at=(0,y,0))

    # Brask's three brass points break over the curved hem of the red mantle.
    opt(m,'brask','chest')
    brass(m)
    for y in (.102,.129,.156):
        m.tube([(-.126,y+.016,.188),(-.086,y,.202),(-.045,y+.016,.211)],.006,seg=5)
    # Voss keeps a sample of each temper strung on a split ring.
    opt(m,'voss','chest')
    brass(m)
    m.tube([(.076+.026*cos(i*pi/6),.08+.026*sin(i*pi/6),.192) for i in range(13)],.004,seg=5)
    for i,colour in enumerate((0x775338,0xac8c64,0x7f929c)):
        m.fixed(colour,surf='metal',metal=.67,rough=.38)
        m.box(.019,.068,.009,at=(.05+.021*i,.03,.196),rot=(0,0,.32*(i-1)),bevel=.003)
    # Wren's lucky shoe is pinned to the waistcoat.
    opt(m,'wren','chest')
    brass(m)
    m.tube([(.104+.024*sin(i*.42),.068-.028*cos(i*.42),surface(.068,.104,clearance=.028))
            for i in range(-5,6)],.007,seg=6)

    # Tally carries a wax tablet with a ruled face and a stylus tucked in the flap.
    opt(m,'tally','chest')
    m.push(at=(-.096,.055,.17),rot=(-.06,-.26,.10))
    B.leather(m).mat(lod=1)
    m.box(.117,.14,.025,bevel=.01)
    m.fixed(0xdec38e,surf='cloth',rough=.88)
    m.box(.093,.109,.009,at=(0,.002,.014),bevel=.003)
    m.fixed(0x50372b,surf='wood',rough=.8)
    for j in range(4):
        m.box(.052+.008*(j%2),.004,.003,at=(-.006,.025-j*.016,.019),bevel=0)
    m.cyl(.006,.006,.165,6,at=(.049,.024,.014))
    brass(m)
    m.box(.042,.022,.012,at=(0,.066,.016),bevel=.004)
    m.pop()

    # Marlo's coiled hawser, bound at the breast with tarred whipping.
    opt(m,'marlo','chest')
    for j in range(3):
        m.fixed((0x946134,0xc68b4d,0xa7784c)[j],surf='cloth',metal=0,rough=.92,lod=1)
        m.tube([(.142+.023*j+.041*sin(a),.004+.308*cos(a)+.007*j,
                 .196*sin(a)+.012) for a in (i*pi/12 for i in range(25))],.016,seg=6)
    B.leather(m)
    m.box(.098,.058,.048,at=(.206,.044,.204),bevel=.014)
    m.fixed(0xaf814c,surf='cloth',rough=.9,lod=2)
    m.tube([(.16+.042*sin(a),.01+.305*cos(a),.196*sin(a)) for a in (i*pi/5 for i in range(11))],.034,seg=4)

    # Ilse's survey poles have alternating pale and dark sight marks.
    opt(m,'ilse','chest')
    for k in (-1,1):
        m.push(at=(k*.119,.091,-.235),rot=(0,0,-k*.18))
        m.fixed(0x7f4433,surf='wood',metal=0,rough=.67,lod=0)
        m.cyl(.016,.02,.71,7)
        m.fixed(0xf1dbac,surf='paint',rough=.65,lod=1)
        for y in (.204,.272,.34):
            m.cyl(.0175,.018,.032,7,at=(0,y,0))
        brass(m)
        m.cyl(.005,.018,.043,7,at=(0,.374,0))
        m.pop()
    m.mat(lod=0)
