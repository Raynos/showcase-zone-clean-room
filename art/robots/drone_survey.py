"""Survey instrument and lift fans in Plumb Drone bone space."""
import math

from lib.kit import PI


def transit(m):
    # The azimuth shoe sits directly on the dome. Its paired standards carry the altitude axle.
    m.on('body')
    m.darkmetal(texel=.8)
    m.lathe([(.115, .143), (.135, .17), (.135, .186), (.105, .202)], 16, at=(0, 0, -.079))
    m.steel(slot='trim', texel=.6)
    m.cyl(.11, .112, .016, 18, at=(0, .207, -.079))
    for side in (-1, 1):
        x = side * .097
        m.paint('body2', texel=1.0)
        m.strut((x, .212, -.156), (x, .322, -.079), .022, .025, 8)
        m.strut((x, .212, -.004), (x, .322, -.079), .022, .025, 8)
        m.steel(slot='trim', texel=.8)
        m.cyl(.044, .043, .041, 12, at=(x, .322, -.079), rot=(0, 0, PI/2))

    # The objective, drawtube and ocular rotate together between the trunnions.
    m.bone('transit', 'body', (0, .322, -.079))
    m.darkmetal(texel=.7)
    m.cyl(.029, .029, .196, 10, rot=(0, 0, PI/2))
    front = (PI/2, 0, 0)
    m.fixed(0x9c805f, surf='metal', metal=.7, rough=.48, texel=1.2)
    m.lathe([(.036, -.19), (.043, -.174), (.043, -.095), (.056, -.082),
             (.058, .066), (.071, .081), (.071, .151)], 16, rot=front)
    m.darkmetal(texel=.9)
    m.lathe([(.042, -.216), (.044, -.198), (.043, -.181)], 14, rot=front)
    m.lathe([(.073, .136), (.080, .147), (.080, .187), (.067, .187),
             (.065, .153)], 20, rot=front, cap=False)
    m.fixed(0x365351, surf='glass', metal=.3, rough=.16, texel=1.25)
    m.sphere(.065, 16, 6, at=(0, 0, .153), scale=(1, 1, .17))
    # The vertical circle is perpendicular to the altitude axle.
    m.steel(slot='trim', texel=.8)
    m.torus(.064, .008, 16, 5, at=(.124, 0, 0), rot=(0, 0, PI/2))
    for i in range(4):
        angle = i * PI/2
        m.strut((.124, 0, 0), (.124, .062*math.cos(angle), .062*math.sin(angle)), .006, .004, 5)
    m.cyl(.025, .025, .054, 10, at=(.122, 0, 0), rot=(0, 0, PI/2))


def rotor(m, hand):
    # Cambered airfoil sections twist from coarse pitch at the root to fine pitch at the tip.
    m.darkmetal(texel=.8)
    m.lathe([(.038, -.012), (.048, -.003), (.048, .012), (.030, .021), (.015, .033)], 12)
    for blade in range(3):
        m.push(rot=(0, blade*2*PI/3, 0))
        sections = []
        for radius, chord, twist, sweep in ((.032,.030,.52,0), (.074,.052,.41,.003),
                (.143,.061,.28,.010), (.203,.046,.19,.020), (.228,.023,.13,.025)):
            ring = []
            for offset, thick in ((-.54,0), (-.29,.13), (.14,.10), (.46,.014), (.20,-.048), (-.30,-.057)):
                chordwise = chord*offset
                ring.append((radius, .008 + chord*.12 + chord*thick + chordwise*math.sin(twist),
                             hand*(sweep + chordwise*math.cos(twist))))
            sections.append(ring)
        m.fixed(0x705e45, surf='wood', metal=.06, rough=.58, texel=1.1)
        m.loft(sections, close_end=False)
        # Rolled brass leading-edge shoe at the tip.
        m.fixed(0xad9a73, surf='metal', metal=.62, rough=.5, texel=.6)
        m.loft([sections[-1], [(x+.008, y, z) for x,y,z in sections[-1]]], close_start=False)
        m.pop()
