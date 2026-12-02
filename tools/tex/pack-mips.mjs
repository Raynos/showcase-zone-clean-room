// The Basis encoder emits Zstandard mip frames at its fast default. Repack the
// existing GPU blocks losslessly for shipping. KTX2 supercompressed levels are
// stored smallest first, without inter-level padding.
import * as zlib from 'node:zlib';

export function packMipFrames(encoded) {
  if (!zlib.zstdCompressSync) return encoded;
  const source = Buffer.from(encoded.buffer, encoded.byteOffset, encoded.byteLength);
  const count = source.readUInt32LE(40);
  if (source.readUInt32LE(44) !== 2) return encoded;
  const offsetAt = level => 80 + 24 * level;
  const first = Number(source.readBigUInt64LE(offsetAt(count - 1)));
  const header = Buffer.from(source.subarray(0, first));
  const sections = [header];
  let cursor = header.length;
  for (let level = count - 1; level >= 0; level--) {
    const entry = offsetAt(level);
    const offset = Number(source.readBigUInt64LE(entry));
    const length = Number(source.readBigUInt64LE(entry + 8));
    const original = source.subarray(offset, offset + length);
    const blocks = zlib.zstdDecompressSync(original);
    const packed = zlib.zstdCompressSync(blocks, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } });
    const frame = packed.length < length ? packed : original;
    header.writeBigUInt64LE(BigInt(cursor), entry);
    header.writeBigUInt64LE(BigInt(frame.length), entry + 8);
    sections.push(frame);
    cursor += frame.length;
  }
  return Buffer.concat(sections);
}
