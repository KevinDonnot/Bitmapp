function merge_tiles(width, height, tiles, max_tex_size) {
 
  let lines = [];

  // ALLOCATE BUFFER ONE TIME
  const line = new Uint8Array(width);
 
  for (let ty = tiles.length-1; ty >= 0; ty--) {

    let tile_h = tiles[ty][0][2];
    for (let y = 0; y<tile_h; y++) {
 
      // EACH LINE, LOOK AT ALL TILES
      let offset = 0;
      for (let tx = 0; tx<tiles[ty].length; tx++) {
        let tile = tiles[ty][tx];
        let pixels = tile[0];
        let tile_w = tile[1];
 
        let row_start = y * tile_w;
        // PICK THE LINE IN THE PIXEL ARRAY AND SET VALUES TO LINE BUFFER
        line.set(pixels.subarray(row_start, row_start + tile_w), offset);
        // INCREMENT OFFSET TO ALLOCATE THE NEXT PIXELS AT THE RIGHT POSITION IN CURRENT LINE
        offset += tile_w;
      }
 
      // COMPRESS EACH LINE WITH CCITT GROUPE 3 1D
      const line_ccitt = encodeRowCCITTG31D(line);
      lines.unshift(line_ccitt);
    }
  }
  return concatenate_uint8arrays(lines);
 
}



function concatenate_uint8arrays(uint8arrays) {
  const totalLength = uint8arrays.reduce(
    (total, uint8array) => total + uint8array.byteLength,
    0,
  );

  const result = new Uint8Array(totalLength);

  let offset = 0;
  uint8arrays.forEach((uint8array) => {
    result.set(uint8array, offset);
    offset += uint8array.byteLength;
  });

  return result;
}




if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof importScripts === 'function') {
  self.onmessage = function (event) {
    
    // INPUT
    const { width, height, tiles, max_tex_size } = event.data || {};


    const merged_image = merge_tiles(width, height, tiles, max_tex_size);

    // OUTPUT
    self.postMessage({
      merged_image
    });
  }
};

/**
 * CCITT Group 3, 1D (Modified Huffman) encoder + bilevel TIFF writer.
 *
 * Designed to run inside a Web Worker. Pure JS, no DOM/Node dependencies,
 * works on arbitrarily large images by writing into a growable buffer
 * instead of allocating one giant array up front.
 *
 * Input contract:
 *   - `pixels` is a Uint8Array, one byte per pixel, row-major, length === width*height.
 *   - Each byte is 0 (black) or 255 (white). Any non-zero value is treated as white;
 *     this matches the common convention of 0=black ink, 255=white paper.
 *
 * Output:
 *   - A single ArrayBuffer containing a complete, valid TIFF file:
 *     bilevel (BitsPerSample=1), Compression=3 (CCITT Group 3), T4Options=0 (1D, no EOL required by us,
 *     but we emit standard EOL codes so the stream is also valid as a bare T.4 stream if extracted),
 *     PhotometricInterpretation=0 (WhiteIsZero) -- see note in code.
 *
 * -------------------------------------------------------------------------
 * WHY WhiteIsZero:
 * CCITT Group 3/4 codecs fundamentally encode runs of two colors, conventionally
 * called "white" and "black", where a *run* starts in white. The TIFF spec
 * (and every real-world decoder: Adobe, libtiff, browsers, Preview.app, etc.)
 * requires PhotometricInterpretation=0 (WhiteIsZero) when Compression=3 or 4,
 * because the CCITT bit-runs are defined relative to white=0/black=1 in the
 * MH/MMR tables themselves. We honor that here unconditionally -- it is not
 * a style choice, it's required for interoperability.
 * -------------------------------------------------------------------------
 */

/* =========================================================================
 * SECTION 1: Modified Huffman (T.4) code tables
 * ========================================================================= */

// Terminating codes (run lengths 0-63) for white and black runs.
// Format: [runLength, bitLength, codeValue]
const WHITE_TERMINATING = [
  [0, 8, 0x35], [1, 6, 0x07], [2, 4, 0x07], [3, 4, 0x08], [4, 4, 0x0B], [5, 4, 0x0C],
  [6, 4, 0x0E], [7, 4, 0x0F], [8, 5, 0x13], [9, 5, 0x14], [10, 5, 0x07], [11, 5, 0x08],
  [12, 6, 0x08], [13, 6, 0x03], [14, 6, 0x34], [15, 6, 0x35], [16, 6, 0x2A], [17, 6, 0x2B],
  [18, 7, 0x27], [19, 7, 0x0C], [20, 7, 0x08], [21, 7, 0x17], [22, 7, 0x03], [23, 7, 0x04],
  [24, 7, 0x28], [25, 7, 0x2B], [26, 7, 0x13], [27, 7, 0x24], [28, 7, 0x18], [29, 8, 0x02],
  [30, 8, 0x03], [31, 8, 0x1A], [32, 8, 0x1B], [33, 8, 0x12], [34, 8, 0x13], [35, 8, 0x14],
  [36, 8, 0x15], [37, 8, 0x16], [38, 8, 0x17], [39, 8, 0x28], [40, 8, 0x29], [41, 8, 0x2A],
  [42, 8, 0x2B], [43, 8, 0x2C], [44, 8, 0x2D], [45, 8, 0x04], [46, 8, 0x05], [47, 8, 0x0A],
  [48, 8, 0x0B], [49, 8, 0x52], [50, 8, 0x53], [51, 8, 0x54], [52, 8, 0x55], [53, 8, 0x24],
  [54, 8, 0x25], [55, 8, 0x58], [56, 8, 0x59], [57, 8, 0x5A], [58, 8, 0x5B], [59, 8, 0x4A],
  [60, 8, 0x4B], [61, 8, 0x32], [62, 8, 0x33], [63, 8, 0x34],
];

// Makeup codes (multiples of 64 up to 1728) shared run-length structure,
// white and black makeup codes differ; codes >=1792 are shared "extended" makeup codes.
const WHITE_MAKEUP = [
  [64, 5, 0x1B], [128, 5, 0x12], [192, 6, 0x17], [256, 7, 0x37], [320, 8, 0x36],
  [384, 8, 0x37], [448, 8, 0x64], [512, 8, 0x65], [576, 8, 0x68], [640, 8, 0x67],
  [704, 9, 0xCC], [768, 9, 0xCD], [832, 9, 0xD2], [896, 9, 0xD3], [960, 9, 0xD4],
  [1024, 9, 0xD5], [1088, 9, 0xD6], [1152, 9, 0xD7], [1216, 9, 0xD8], [1280, 9, 0xD9],
  [1344, 9, 0xDA], [1408, 9, 0xDB], [1472, 9, 0x98], [1536, 9, 0x99], [1600, 9, 0x9A],
  [1664, 6, 0x18], [1728, 9, 0x9B],
];

const BLACK_TERMINATING = [
  [0, 10, 0x37], [1, 3, 0x02], [2, 2, 0x03], [3, 2, 0x02], [4, 3, 0x03], [5, 4, 0x03],
  [6, 4, 0x02], [7, 5, 0x03], [8, 6, 0x05], [9, 6, 0x04], [10, 7, 0x04], [11, 7, 0x05],
  [12, 7, 0x07], [13, 8, 0x04], [14, 8, 0x07], [15, 9, 0x18], [16, 10, 0x17], [17, 10, 0x18],
  [18, 10, 0x08], [19, 11, 0x67], [20, 11, 0x68], [21, 11, 0x6C], [22, 11, 0x37], [23, 11, 0x28],
  [24, 11, 0x17], [25, 11, 0x18], [26, 12, 0xCA], [27, 12, 0xCB], [28, 12, 0xCC], [29, 12, 0xCD],
  [30, 12, 0x68], [31, 12, 0x69], [32, 12, 0x6A], [33, 12, 0x6B], [34, 12, 0xD2], [35, 12, 0xD3],
  [36, 12, 0xD4], [37, 12, 0xD5], [38, 12, 0xD6], [39, 12, 0xD7], [40, 12, 0x6C], [41, 12, 0x6D],
  [42, 12, 0xDA], [43, 12, 0xDB], [44, 12, 0x54], [45, 12, 0x55], [46, 12, 0x56], [47, 12, 0x57],
  [48, 12, 0x64], [49, 12, 0x65], [50, 12, 0x52], [51, 12, 0x53], [52, 12, 0x24], [53, 12, 0x37],
  [54, 12, 0x38], [55, 12, 0x27], [56, 12, 0x28], [57, 12, 0x58], [58, 12, 0x59], [59, 12, 0x2B],
  [60, 12, 0x2C], [61, 12, 0x5A], [62, 12, 0x66], [63, 12, 0x67],
];

const BLACK_MAKEUP = [
  [64, 10, 0x0F], [128, 12, 0xC8], [192, 12, 0xC9], [256, 12, 0x5B], [320, 12, 0x33],
  [384, 12, 0x34], [448, 12, 0x35], [512, 13, 0x6C], [576, 13, 0x6D], [640, 13, 0x4A],
  [704, 13, 0x4B], [768, 13, 0x4C], [832, 13, 0x4D], [896, 13, 0x72], [960, 13, 0x73],
  [1024, 13, 0x74], [1088, 13, 0x75], [1152, 13, 0x76], [1216, 13, 0x77], [1280, 13, 0x52],
  [1344, 13, 0x53], [1408, 13, 0x54], [1472, 13, 0x55], [1536, 13, 0x5A], [1600, 13, 0x5B],
  [1664, 13, 0x64], [1728, 13, 0x65],
];

// Extended makeup codes, shared between white and black, for runs 1792-2560.
const EXTENDED_MAKEUP = [
  [1792, 11, 0x08], [1856, 11, 0x0C], [1920, 11, 0x0D], [1984, 12, 0x12], [2048, 12, 0x13],
  [2112, 12, 0x14], [2176, 12, 0x15], [2240, 12, 0x16], [2304, 12, 0x17], [2368, 12, 0x1C],
  [2432, 12, 0x1D], [2496, 12, 0x1E], [2560, 12, 0x1F],
];

// EOL code: 000000000001 (12 bits)
const EOL_BITS = 12;
const EOL_CODE = 0x001;

/**
 * Build a flat lookup array indexed by run length -> {bits, code}, for fast encoding.
 * We build maps keyed by exact run length for terminating codes (0-63), and
 * sorted descending arrays for makeup codes so we can greedily subtract the
 * largest applicable makeup code.
 */
function buildTables() {
  const whiteTerm = new Array(64);
  for (const [run, bits, code] of WHITE_TERMINATING) whiteTerm[run] = { bits, code };

  const blackTerm = new Array(64);
  for (const [run, bits, code] of BLACK_TERMINATING) blackTerm[run] = { bits, code };

  // Makeup tables: combine color-specific makeup with shared extended makeup,
  // sorted descending by run length for greedy matching.
  const whiteMakeup = [...WHITE_MAKEUP, ...EXTENDED_MAKEUP]
    .map(([run, bits, code]) => ({ run, bits, code }))
    .sort((a, b) => b.run - a.run);

  const blackMakeup = [...BLACK_MAKEUP, ...EXTENDED_MAKEUP]
    .map(([run, bits, code]) => ({ run, bits, code }))
    .sort((a, b) => b.run - a.run);

  return { whiteTerm, blackTerm, whiteMakeup, blackMakeup };
}

const TABLES = buildTables();

/* =========================================================================
 * SECTION 2: Bit writer
 *
 * Writes MSB-first bits into a growable Uint8Array, which is the bit
 * order TIFF/CCITT requires (FillOrder=1, the TIFF default).
 * ========================================================================= */

class BitWriter {
  constructor(initialCapacityBytes = 1 << 16) {
    this.buf = new Uint8Array(initialCapacityBytes);
    this.byteLength = 0;     // number of fully-committed bytes
    this.curByte = 0;        // bits accumulating for the current byte
    this.curBitCount = 0;    // how many bits are currently in curByte (0-7)
  }

  _ensureCapacity(extraBytes) {
    const needed = this.byteLength + extraBytes;
    if (needed <= this.buf.length) return;
    let newCap = this.buf.length;
    while (newCap < needed) newCap *= 2;
    const next = new Uint8Array(newCap);
    next.set(this.buf.subarray(0, this.byteLength));
    this.buf = next;
  }

  /** Write `bits`-many bits from `code`, MSB first. bits in [1,16] for our tables (max 13 here, but keep headroom). */
  writeBits(code, bits) {
    // Process from the most significant bit of `code` (within `bits` width) downward.
    let remaining = bits;
    while (remaining > 0) {
      const bitsLeftInByte = 8 - this.curBitCount;
      const take = Math.min(bitsLeftInByte, remaining);
      // Extract `take` bits starting at position (remaining - take) from the code.
      const shift = remaining - take;
      const chunk = (code >>> shift) & ((1 << take) - 1);
      this.curByte = (this.curByte << take) | chunk;
      this.curBitCount += take;
      remaining -= take;

      if (this.curBitCount === 8) {
        this._ensureCapacity(1);
        this.buf[this.byteLength++] = this.curByte & 0xFF;
        this.curByte = 0;
        this.curBitCount = 0;
      }
    }
  }

  /** Pad the current partial byte with 0 bits and flush it, if any bits are pending. */
  flushToByteBoundary() {
    if (this.curBitCount > 0) {
      this.curByte = this.curByte << (8 - this.curBitCount);
      this._ensureCapacity(1);
      this.buf[this.byteLength++] = this.curByte & 0xFF;
      this.curByte = 0;
      this.curBitCount = 0;
    }
  }

  /** Total bits written so far (including any pending partial byte). */
  get bitLength() {
    return this.byteLength * 8 + this.curBitCount;
  }

  /** Return a Uint8Array view containing exactly the committed bytes (post byte-align). */
  toUint8Array() {
    this.flushToByteBoundary();
    return this.buf.subarray(0, this.byteLength);
  }
}

/* =========================================================================
 * SECTION 3: Run-length extraction from a 0/255 pixel row
 * ========================================================================= */

/**
 * Convert one row of 0/255 pixel bytes into an array of run lengths,
 * alternating white-run, black-run, white-run, ... starting with white
 * (a leading run of length 0 is emitted if the row starts with black,
 * which is the standard CCITT convention).
 *
 * @param {Uint8Array} row - subarray view, one byte per pixel, 0=black/255=white (any nonzero = white)
 * @returns {Uint32Array} runs, first run is always a white run (possibly 0-length)
 */
function rowToRuns(row) {
  const width = row.length;
  // Worst case (alternating every pixel) needs `width` runs; allocate generously
  // then trim. We avoid push() to keep this allocation-light for huge rows.
  const runs = new Uint32Array(width + 1);
  let runCount = 0;

  let isWhite = true; // CCITT rows always start "as if" describing a white run first
  let runLen = 0;
  let i = 0;

  while (i < width) {
    const pixelIsWhite = row[i] !== 0;
    if (pixelIsWhite === isWhite) {
      runLen++;
      i++;
    } else {
      runs[runCount++] = runLen;
      isWhite = !isWhite;
      runLen = 0;
      // do not advance i; re-test this pixel against the new color
    }
  }
  runs[runCount++] = runLen; // final run
  return runs.subarray(0, runCount);
}

/* =========================================================================
 * SECTION 4: Encode a single run length (with makeup codes if >= 64)
 * ========================================================================= */

function writeRun(bitWriter, runLength, isWhite) {
  const termTable = isWhite ? TABLES.whiteTerm : TABLES.blackTerm;
  const makeupTable = isWhite ? TABLES.whiteMakeup : TABLES.blackMakeup;

  let remaining = runLength;

  // Emit makeup codes greedily while remaining >= 64.
  // Standard T.4 encoding for runs >=64: one or more makeup codes (each consuming a
  // multiple-of-64 chunk, largest-first) followed by exactly one terminating code
  // for the remainder (0-63).
  while (remaining >= 64) {
    // Find the largest makeup code <= remaining.
    let chosen = null;
    for (const entry of makeupTable) {
      if (entry.run <= remaining) { chosen = entry; break; }
    }
    // chosen is guaranteed non-null because makeup tables include 1792 (<=64 always true for remaining>=64... )
    // Actually smallest makeup is 64, so this always finds a match when remaining>=64.
    bitWriter.writeBits(chosen.code, chosen.bits);
    remaining -= chosen.run;
  }

  // Terminating code for whatever remains (0-63).
  const term = termTable[remaining];
  bitWriter.writeBits(term.code, term.bits);
}

/* =========================================================================
 * SECTION 5: Top-level encoder
 * ========================================================================= */

/**
 * Encode a bilevel image (0/255 Uint8Array, row-major) as CCITT Group 3, 1D.
 *
 * @param {Uint8Array} pixels - length must equal width*height
 * @param {number} width
 * @param {number} height
 * @param {object} [options]
 * @param {boolean} [options.includeEOL=true] - emit the 12-bit EOL code before each row.
 *        Standalone T.4 1D streams conventionally include EOL; when embedding in TIFF,
 *        EOL is optional but harmless and many readers (and the spec's RowsPerStrip-based
 *        sync logic) tolerate or ignore it. We default to including it for maximum
 *        compatibility with strict T.4 consumers; set false for slightly smaller output
 *        in TIFF contexts where you control the decoder.
 * @param {function(number):void} [options.onProgress] - called with a 0..1 fraction periodically.
 * @param {number} [options.progressEveryRows=64] - throttle progress callback frequency.
 * @param {boolean} [options.flipVertical=false] - read source rows bottom-to-top instead of
 *        top-to-bottom. TIFF (and Canvas2D getImageData) store row 0 as the TOP of the image.
 *        WebGL's gl.readPixels() returns row 0 as the BOTTOM of the image (OpenGL's coordinate
 *        origin is bottom-left), so pixel buffers sourced from readPixels() will render upside
 *        down unless flipped. Set this to true in that case. This reads rows in reverse order
 *        without mutating or copying the input buffer.
 * @returns {Uint8Array} the encoded CCITT bitstream, byte-aligned at the end (not per-row).
 */
function encodeCCITTG31D(pixels, width, height, options = {}) {
  if (!(pixels instanceof Uint8Array)) {
    throw new TypeError('pixels must be a Uint8Array');
  }
  if (width <= 0 || height <= 0 || (width | 0) !== width || (height | 0) !== height) {
    throw new RangeError('width and height must be positive integers');
  }
  if (pixels.length !== width * height) {
    throw new RangeError(
      `pixels.length (${pixels.length}) must equal width*height (${width * height})`
    );
  }

  const includeEOL = options.includeEOL !== false;
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
  const progressEveryRows = options.progressEveryRows > 0 ? options.progressEveryRows : 64;
  const flipVertical = !!options.flipVertical;

  // Heuristic initial capacity: assume modest compression ratio to reduce reallocations.
  const initialCapacity = Math.max(1024, Math.ceil((width * height) / 16));
  const writer = new BitWriter(initialCapacity);

  for (let y = 0; y < height; y++) {
    if (includeEOL) {
      writer.writeBits(EOL_CODE, EOL_BITS);
    }

    // sourceY is which row of the input buffer corresponds to output row y.
    // Plain copy when not flipping; mirrored index when the source buffer's
    // row 0 is the bottom of the image (e.g. WebGL readPixels()).
    const sourceY = flipVertical ? (height - 1 - y) : y;
    const rowStart = sourceY * width;
    const row = pixels.subarray(rowStart, rowStart + width);
    const runs = rowToRuns(row);

    let isWhite = true;
    for (let r = 0; r < runs.length; r++) {
      writeRun(writer, runs[r], isWhite);
      isWhite = !isWhite;
    }

    if (onProgress && (y % progressEveryRows === 0 || y === height - 1)) {
      onProgress((y + 1) / height);
    }
  }

  return writer.toUint8Array();
}

/* =========================================================================
 * SECTION 5b: Single-row encoder
 *
 * Encode a single bilevel row (0/255 Uint8Array) as a byte-aligned CCITT
 * Group 3 1D bitstream with leading EOL. Designed to be called once per row
 * in a streaming or incremental pipeline: concatenate the returned Uint8Arrays
 * to build the full CCITT data stream, then pass it to buildTIFF().
 *
 * Byte-alignment per row is required here because you will concatenate raw
 * byte arrays. The CCITT spec allows the final row to be unaligned only when
 * the stream is consumed as a unit (as in encodeCCITTG31D above, where
 * byte-alignment happens once at the very end). In a row-by-row pipeline the
 * byte boundary between rows is the only natural concatenation point, so each
 * row is independently padded to a whole number of bytes with 0 fill bits.
 * Most decoders tolerate these intra-stream fill bits because the next EOL
 * code (11 zero bits + 1) is self-synchronising.
 * ========================================================================= */

/**
 * Encode a single bilevel row as CCITT Group 3 1D, byte-aligned, with EOL.
 *
 * Intended for streaming / incremental pipelines where rows are encoded one
 * at a time and the resulting Uint8Arrays are concatenated. Example:
 *
 *   const strips = rows.map(row => encodeRowCCITTG31D(row));
 *   const totalLen = strips.reduce((s, r) => s + r.length, 0);
 *   const ccittData = new Uint8Array(totalLen);
 *   let offset = 0;
 *   for (const strip of strips) { ccittData.set(strip, offset); offset += strip.length; }
 *   const tiffBuffer = buildTIFF(ccittData, width, height);
 *
 * @param {Uint8Array} row - one row of bilevel pixels, values 0 (black) or 255 (white).
 *   Any non-zero value is treated as white. Length must be exactly `width` pixels.
 * @returns {Uint8Array} EOL code + MH-encoded run codes, padded to a byte boundary.
 *   Ownership is exclusive — the returned buffer is not shared with any internal state.
 */
function encodeRowCCITTG31D(row) {
  if (!(row instanceof Uint8Array)) {
    throw new TypeError('row must be a Uint8Array');
  }
  if (row.length === 0) {
    throw new RangeError('row must contain at least one pixel');
  }

  // Initial capacity: EOL (2 bytes) + worst-case run codes.
  // Worst case is alternating pixels on a very wide row, but a small fixed
  // buffer is fine here since BitWriter grows automatically.
  const writer = new BitWriter(Math.max(64, Math.ceil(row.length / 4)));

  writer.writeBits(EOL_CODE, EOL_BITS);

  const runs = rowToRuns(row);
  let isWhite = true;
  for (let r = 0; r < runs.length; r++) {
    writeRun(writer, runs[r], isWhite);
    isWhite = !isWhite;
  }

  // Pad to byte boundary. The returned buffer is fully self-contained.
  return writer.toUint8Array();
}
