const TAG = {
  ImageWidth: 256,
  ImageLength: 257,
  BitsPerSample: 258,
  Compression: 259,
  PhotometricInterpretation: 262,
  StripOffsets: 273,
  RowsPerStrip: 278,
  StripByteCounts: 279,
  XResolution: 282,
  YResolution: 283,
  ResolutionUnit: 296,
  T4Options: 292,
  Software: 305,
};

const TYPE = {
  SHORT: 3,
  LONG: 4,
  RATIONAL: 5,
  ASCII: 2,
};

/**
 * Build a complete TIFF file (little-endian) containing one bilevel image
 * compressed with CCITT Group 3 1D.
 *
 * @param {Uint8Array} ccittData - output of encodeCCITTG31D
 * @param {number} width
 * @param {number} height
 * @param {object} [options]
 * @param {number} [options.xResolution=200] - in resolutionUnit units (default: pixels/inch)
 * @param {number} [options.yResolution=200]
 * @param {number} [options.resolutionUnit=2] - 1=none, 2=inch, 3=cm
 * @param {boolean} [options.includeEOL=true] - must match what was passed to encodeCCITTG31D;
 *        used to set T4Options bit 4 (0x4, "T4Options" group3 2D flag is bit0; EOL-byte-aligning
 *        is not separately flagged -- see note below). T4Options here only encodes 1D vs 2D (bit 0 = 0 for 1D).
 * @returns {ArrayBuffer} a complete .tiff file
 */
function buildTIFF(ccittData, width, height, options = {}) {
  const xResolution = options.xResolution || 300;
  const yResolution = options.yResolution || 300;
  const resolutionUnit = options.resolutionUnit || 2;
  const software = 'Bitmapp.cc';

  // --- Layout plan -------------------------------------------------------
  // [0..8)   Header (8 bytes)
  // [8..N)   Image data (CCITT stream), N = 8 + ccittData.length
  // [N..M)   IFD (fixed-size entries + any out-of-line values: ASCII strings, RATIONALs)
  //
  // We place image data immediately after the header (offset 8), and the IFD
  // (plus its overflow values) after the image data. This keeps StripOffsets
  // simple and avoids needing a second pass to fix up offsets.

  const IFD_ENTRY_COUNT = 13; // see entries[] below
  const IFD_HEADER_SIZE = 2;                  // count of entries (uint16)
  const IFD_ENTRY_SIZE = 12;                  // each entry is 12 bytes
  const IFD_NEXT_OFFSET_SIZE = 4;              // next-IFD offset (0 = none)

  const imageDataOffset = 8;
  const imageDataLength = ccittData.length;
  const ifdOffset = imageDataOffset + imageDataLength + (imageDataLength % 2); // word-align IFD

  const ifdEntriesStart = ifdOffset + IFD_HEADER_SIZE;
  const ifdEntriesEnd = ifdEntriesStart + IFD_ENTRY_COUNT * IFD_ENTRY_SIZE;
  let overflowOffset = ifdEntriesEnd + IFD_NEXT_OFFSET_SIZE;

  // Reserve space for overflow values (values >4 bytes, or ASCII/RATIONAL needing
  // out-of-line storage). We compute sizes up front, in the exact order we will
  // write them, so each gets a fixed offset before we serialize the IFD entries.
  function align2(n) { return n + (n % 2); }

  const xResOffset = overflowOffset;
  overflowOffset += 8; // RATIONAL = 2x uint32
  const yResOffset = overflowOffset;
  overflowOffset += 8;
  const softwareOffset = overflowOffset;
  const softwareBytes = software.length + 1; // NUL-terminated ASCII
  overflowOffset += align2(softwareBytes);

  const totalFileSize = overflowOffset;

  const out = new ArrayBuffer(totalFileSize);
  const bytes = new Uint8Array(out);
  const view = new DataView(out);

  const LE = true;

  // --- Header --------------------------------------------------------------
  bytes[0] = 0x49; bytes[1] = 0x49; // "II" little-endian
  view.setUint16(2, 42, LE);        // TIFF magic number
  view.setUint32(4, ifdOffset, LE); // offset to first IFD

  // --- Image data ------------------------------------------------------------
  bytes.set(ccittData, imageDataOffset);
  // (padding byte between data and IFD, if any, is already zero by ArrayBuffer init)

  // --- IFD entries -----------------------------------------------------------
  // Each IFD entry: tag(2) type(2) count(4) valueOrOffset(4)
  function writeShortInlineEntry(entryIndex, tag, value) {
    const off = ifdEntriesStart + entryIndex * IFD_ENTRY_SIZE;
    view.setUint16(off, tag, LE);
    view.setUint16(off + 2, TYPE.SHORT, LE);
    view.setUint32(off + 4, 1, LE);
    view.setUint16(off + 8, value, LE); // SHORT values <4 bytes are left-justified in the 4-byte field for II order... actually for little-endian, value occupies low bytes
    view.setUint16(off + 10, 0, LE);
  }

  function writeLongInlineEntry(entryIndex, tag, value) {
    const off = ifdEntriesStart + entryIndex * IFD_ENTRY_SIZE;
    view.setUint16(off, tag, LE);
    view.setUint16(off + 2, TYPE.LONG, LE);
    view.setUint32(off + 4, 1, LE);
    view.setUint32(off + 8, value, LE);
  }

  function writeRationalEntry(entryIndex, tag, valueOffset) {
    const off = ifdEntriesStart + entryIndex * IFD_ENTRY_SIZE;
    view.setUint16(off, tag, LE);
    view.setUint16(off + 2, TYPE.RATIONAL, LE);
    view.setUint32(off + 4, 1, LE);
    view.setUint32(off + 8, valueOffset, LE);
  }

  function writeAsciiEntry(entryIndex, tag, count, valueOffset) {
    const off = ifdEntriesStart + entryIndex * IFD_ENTRY_SIZE;
    view.setUint16(off, tag, LE);
    view.setUint16(off + 2, TYPE.ASCII, LE);
    view.setUint32(off + 4, count, LE);
    view.setUint32(off + 8, valueOffset, LE);
  }

  // Entries MUST be written in ascending tag order per the TIFF spec.
  let idx = 0;
  writeLongInlineEntry(idx++, TAG.ImageWidth, width);
  writeLongInlineEntry(idx++, TAG.ImageLength, height);
  writeShortInlineEntry(idx++, TAG.BitsPerSample, 1);
  writeShortInlineEntry(idx++, TAG.Compression, 3); // CCITT Group 3
  writeShortInlineEntry(idx++, TAG.PhotometricInterpretation, 0); // WhiteIsZero (required for CCITT)
  writeLongInlineEntry(idx++, TAG.StripOffsets, imageDataOffset);
  writeLongInlineEntry(idx++, TAG.RowsPerStrip, height); // single strip
  writeLongInlineEntry(idx++, TAG.StripByteCounts, imageDataLength);
  writeRationalEntry(idx++, TAG.XResolution, xResOffset);
  writeRationalEntry(idx++, TAG.YResolution, yResOffset);
  // T4Options (292) must come before ResolutionUnit (296) to keep tags in ascending order.
  // bit0=0 means 1D (Modified Huffman), bit1=0 means uncompressed mode disabled,
  // bit2=0 means no fill bits forced before EOL. We use 0 (pure 1D MH, our default).
  writeLongInlineEntry(idx++, TAG.T4Options, 0);
  writeShortInlineEntry(idx++, TAG.ResolutionUnit, resolutionUnit);
  writeAsciiEntry(idx++, TAG.Software, softwareBytes, softwareOffset);

  if (idx !== IFD_ENTRY_COUNT) {
    throw new Error(`internal error: wrote ${idx} IFD entries, expected ${IFD_ENTRY_COUNT}`);
  }

  // entry count + next-IFD pointer
  view.setUint16(ifdOffset, IFD_ENTRY_COUNT, LE);
  view.setUint32(ifdEntriesEnd, 0, LE); // no next IFD

  // --- Overflow values ---------------------------------------------------
  // XResolution / YResolution as RATIONAL (numerator/denominator), e.g. 200/1
  view.setUint32(xResOffset, xResolution, LE);
  view.setUint32(xResOffset + 4, 1, LE);
  view.setUint32(yResOffset, yResolution, LE);
  view.setUint32(yResOffset + 4, 1, LE);

  // Software ASCII string (NUL-terminated)
  for (let i = 0; i < software.length; i++) {
    bytes[softwareOffset + i] = software.charCodeAt(i);
  }
  bytes[softwareOffset + software.length] = 0;

  return out;
}


/* =========================================================================
 * SECTION 8: Web Worker message-handling scaffold
 *
 * This section is what you'd actually load *inside* the worker file.
 * It expects messages of the shape:
 *   { type: 'encode', pixels: Uint8Array (transferred), width, height, options }
 * and posts back:
 *   { type: 'progress', fraction: number }   (repeated)
 *   { type: 'done', blob: Blob }             (once, on success — Blob of type 'image/tiff')
 *   { type: 'error', message: string }      (once, on failure)
 *
 * The TIFF is built as an ArrayBuffer internally (so the encoder/buildTIFF code
 * stays untouched), then wrapped in a Blob right before posting. Blob is the
 * right shape for the main thread to hand directly to URL.createObjectURL(),
 * an <a download>, fetch()'s body, FileReader, or IndexedDB — no extra
 * wrapping needed on the receiving end. Note Blob is NOT transferable (no
 * second postMessage argument); the browser clones it efficiently on its own,
 * and the underlying ArrayBuffer becomes unreachable from the worker right
 * after, so there is no extra retained memory.
 *
 * This block only runs in a worker context (checked via `self` + absence of `window`),
 * so this same file is safe to import in a main-thread test harness too.
 * ========================================================================= */


if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof importScripts === 'function') {
  self.onmessage = function (event) {
    
    // INPUT
    const { width, height, ccitt_data, options } = event.data || {};
    
    //console.log("DEPUIS_TIFF", ccitt_data);
//
    const tiffData = buildTIFF(ccitt_data, width, height, options);
    const blob = new Blob([tiffData], { type: 'image/tiff' });
    // OUTPUT
    self.postMessage({
      blob,
    });
  }
};