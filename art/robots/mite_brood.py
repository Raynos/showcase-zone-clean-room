"""Two lift rails, four docking shoes and the folded larvae carried by a brood mother."""
from lib.kit import PI


def rack(m, variant):
    name = 'opt_' + variant + '_rack'
    m.bone(name, 'chassis', (0, .22, 0))
    # The centre stays open above the parent's power cell. Two guided plungers
    # on each side carry the tray above the timber sill when the lid releases.
    for side in (-1, 1):
        x = side * .123
        m.darkmetal(texel=.8)
        m.box(.184, .024, .389, at=(x, 0, 0), bevel=.007)
        for z in (-.119, .118):
            m.steel(texel=.7)
            m.cyl(.022, .020, .16, 8, at=(x, -.085, z))
        m.fixed(0xab7647, surf='metal', metal=.68, rough=.52, texel=.9)
        m.box(.018, .036, .394, at=(side*.213, .014, 0), bevel=.004)
    for z in (-.186, .182):
        m.fixed(0x686c62, surf='metal', metal=.71, rough=.55, texel=.8)
        m.box(.435, .025, .025, at=(0, .004, z), bevel=.003)

    # Stagger port and starboard pairs so the rear crowns show above the fronts.
    for i, (x, z) in enumerate(((-.123, .095), (.123, .095), (-.123, -.092), (.123, -.092))):
        m.on(name)
        m.fixed(0xa08050, surf='metal', metal=.73, rough=.48, texel=.85)
        m.cyl(.083, .066, .030, 10, at=(x, .022, z), scale=(1, 1, 1.06))
        m.rubber(texel=.66)
        m.cyl(.068, .068, .013, 10, at=(x, .039, z), scale=(1, 1, 1.06))
        # Recessed contact and guide notches remain visible after ejection.
        m.fixed(0xae8051, surf='metal', metal=.7, rough=.47, texel=.75)
        m.box(.016, .008, .078, at=(x, .048, z), bevel=.002)
        for side in (-1, 1):
            m.box(.015, .028, .041, at=(x+side*.077, .039, z), bevel=.003)
        m.bone('opt_' + variant + '_pod' + str(i), name, (x, .047, z))
        larva(m, i)


def larva(m, i):
    # A jointed survey bug folded into its shoe. The glass sits between two
    # stamped mandibles; the folded legs leave a black seam along its carapace.
    m.darkmetal(texel=.85)
    m.box(.133, .065, .14, at=(0, .040, -.001), bevel=.021)
    colors = (0xb5753d, 0x467b80, 0x758b8c, 0xc68c45)
    m.fixed(colors[i], surf='paint', metal=.37, rough=.55, texel=1.05)
    m.sphere(.077, 10, 6, at=(0, .077, -.013), scale=(.94, .94, .95))
    m.fixed(0xb49d72, surf='metal', metal=.65, rough=.52, texel=.8)
    m.box(.024, .016, .089, at=(0, .143, -.012), rot=(.1, 0, 0), bevel=.005)
    m.fixed(0x293632, surf='metal', metal=.55, rough=.47, texel=.8)
    m.cyl(.039, .043, .034, 10, at=(0, .083, .050), rot=(PI/2, 0, 0))
    m.fixed(0xffbb65, surf='glass', metal=.15, rough=.22, emit=.48, texel=.7)
    m.sphere(.028, 8, 4, at=(0, .084, .067), scale=(1, .78, .38))
    for side in (-1, 1):
        m.fixed(0x948468, surf='metal', metal=.69, rough=.48, texel=.8)
        m.strut((side*.047,.096,-.033), (side*.077,.054,.032), .013,.011,5)
        m.strut((side*.077,.054,.032), (side*.045,.037,.073), .011,.008,5)
