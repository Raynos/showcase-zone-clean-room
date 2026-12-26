/** Geometry in metres, in the grip frame of the authored staves. */
export const BOW_SHAPE = {
  trainer_bow: { y: .645, z: -.14 },
  tension_bow: { y: .6, z: -.155 },
  arcstring: { y: .675, z: -.15 },
} as const;

/** Draw length from brace to full draw (m). */
export const DRAW_LEN = .44;
/** The arrow clears the glove and runs down the right of the stave. */
export const NOCK_X = -.03, NOCK_Y = .078;
