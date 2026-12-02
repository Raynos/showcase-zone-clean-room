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
    # The red, replaceable keeper bars lean back with the loaded tray.
    m.fixed(0x9a5036, surf='paint', metal=.45, rough=.58, texel=.9)
    for x in (-.207, .207):
        m.strut((x, .015, .182), (x, .098, .177), .012, .010, 6)
    for y in (.051, .092):
        m.strut((-.21, y, .180), (.21, y, .180), .009, .009, 7)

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
    m.box(.128, .082, .132, at=(0, .049, -.002), bevel=.018)
    colors = (0xc28d48, 0x557685, 0x697e8e, 0xaf573a)
    m.fixed(colors[i], surf='paint', metal=.37, rough=.55, texel=1.05)
    for y, radius in ((.040,.060), (.071,.066), (.101,.071)):
        m.cyl(radius, radius*.93, .028, 10, at=(0,y,-.003), scale=(1,1,.94), bevel=.003)
    m.fixed(0x506581 if i in (0, 2) else colors[i], surf='paint', metal=.34, rough=.46, texel=1)
    m.sphere(.074, 10, 6, at=(0, .123, -.008), scale=(1, .73, .96))
    m.fixed(0x293632, surf='metal', metal=.55, rough=.47, texel=.8)
    m.cyl(.030, .034, .022, 10, at=(0, .129, .057), rot=(PI/2, 0, 0))
    m.fixed(0xe9b876, surf='glass', metal=.18, rough=.24, emit=.30, texel=.7)
    m.sphere(.019, 8, 4, at=(0, .130, .069), scale=(1, .85, .44))
    for side in (-1, 1):
        m.fixed(0x948468, surf='metal', metal=.69, rough=.48, texel=.8)
        m.strut((side*.047,.096,-.033), (side*.077,.054,.032), .013,.011,5)
        m.strut((side*.077,.054,.032), (side*.045,.037,.073), .011,.008,5)
