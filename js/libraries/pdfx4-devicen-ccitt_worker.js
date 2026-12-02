/* pdfx4-devicen-ccitt.worker.js  (raw CCITT variant)
 * PDF/X-4 oriented generator:
 * - input images are RAW CCITT Group 3 1D data (no TIFF container)
 * - each CCITT stream is embedded unchanged as a PDF ImageMask (CCITTFaxDecode)
 * - common DeviceN color space for all process/spot colorants
 * - real overprint: OP=true, op=true, OPM=1
 * - embedded ICC OutputIntent
 * - XMP PDF/X-4 metadata
 * - no external libraries
 *
 * Input:
 * {
 *   widthMm, heightMm,
 *   bleedMm?: number,
 *   widthPx, heightPx,           // pixel size of the CCITT rasters (all images identical)
 *   photometric?: 0|1,           // 0 = WhiteIsZero (default), 1 = BlackIsZero
 *   iccBlob: Blob|ArrayBuffer|Uint8Array,
 *   images: [{
 *     blob: Blob|ArrayBuffer|Uint8Array,   // raw CCITT Group 3 1D data
 *     plate: {
 *       type: "CMYK"|"SPOT",
 *       name: "Cyan"|"Magenta"|"Yellow"|"Black"|spotName,
 *       cmyk?: [C,M,Y,K] // only required/relevant for SPOT alternate
 *     }
 *   }]
 * }
 *
 * Output:
 * {type:"progress", progress:0..100, stage:string}
 * {type:"done", blob: Blob}
 * {type:"error", message:string}
 */

"use strict";

const CMYK = {
    cyan: { name: "Cyan", cmyk: [1, 0, 0, 0] },
    magenta: { name: "Magenta", cmyk: [0, 1, 0, 0] },
    yellow: { name: "Yellow", cmyk: [0, 0, 1, 0] },
    black: { name: "Black", cmyk: [0, 0, 0, 1] },
};

function fail(msg) {
    throw new Error(msg);
}

function progress(p, stage) {
    self.postMessage({
        type: "progress",
        progress: Math.max(0, Math.min(100, p | 0)),
        stage,
    });
}

function asU8(v) {
    if (v instanceof Uint8Array) return v;
    if (v instanceof ArrayBuffer) return new Uint8Array(v);
    if (v && v.buffer instanceof ArrayBuffer)
        return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    return null;
}

async function readBytes(v) {
    if (v instanceof Blob) return new Uint8Array(await v.arrayBuffer());
    const u = asU8(v);
    if (u) return new Uint8Array(u);
    fail("Expected Blob, ArrayBuffer or Uint8Array.");
}

function be32(a, o) {
    return (
        (a[o] * 0x1000000 + (a[o + 1] << 16) + (a[o + 2] << 8) + a[o + 3]) >>> 0
    );
}

function pdfName(s) {
    const bytes = new TextEncoder().encode(String(s));
    let out = "";
    for (const b of bytes) {
        const safe =
            (b >= 0x41 && b <= 0x5a) ||
            (b >= 0x61 && b <= 0x7a) ||
            (b >= 0x30 && b <= 0x39) ||
            b === 0x2d ||
            b === 0x2b ||
            b === 0x5f ||
            b === 0x2e;
        out += safe
            ? String.fromCharCode(b)
            : "#" + b.toString(16).padStart(2, "0").toUpperCase();
    }
    if (!out || out === "-" || out === ".") out = "Colorant";
    return "/" + out;
}

function pdfStr(s) {
    const bytes = new TextEncoder().encode(String(s));
    let out = "(";
    for (const b of bytes) {
        if (b === 40 || b === 41 || b === 92)
            out += "\\" + String.fromCharCode(b);
        else if (b === 10) out += "\\n";
        else if (b === 13) out += "\\r";
        else if (b === 9) out += "\\t";
        else if (b < 32 || b > 126)
            out += "\\" + b.toString(8).padStart(3, "0");
        else out += String.fromCharCode(b);
    }
    return out + ")";
}

function hexString(bytes) {
    let s = "<";
    for (const b of bytes) s += b.toString(16).padStart(2, "0");
    return s + ">";
}

function concatU8(...parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parts) {
        o.set(p, k);
        k += p.length;
    }
    return o;
}

// Raw CCITT input: the blob IS the CCITT Group 3 1D bitstream.
function readCCITT(bytes, input) {
    const width = Number(input.widthPx);
    const height = Number(input.heightPx);
    const photometric = Number(input.photometric ?? 0);
    if (!Number.isInteger(width) || width <= 0)
        fail("widthPx must be a positive integer.");
    if (!Number.isInteger(height) || height <= 0)
        fail("heightPx must be a positive integer.");
    if (photometric !== 0 && photometric !== 1)
        fail("photometric must be 0 (WhiteIsZero) or 1 (BlackIsZero).");
    if (!bytes.length) fail("Empty CCITT data.");

    const CCITT_data = bytes;

    return {
        width,
        height,
        photometric,
        strips: [{ data: CCITT_data, rows: height }],
    };
}

function validateICC(a) {
    if (a.length < 128) fail("ICC profile is too short.");
    const size = be32(a, 0);
    if (size < 128 || size > a.length) fail("Invalid ICC profile size.");
    const colorSpace = String.fromCharCode(a[16], a[17], a[18], a[19]);
    const pcs = String.fromCharCode(a[20], a[21], a[22], a[23]);
    return { size, colorSpace, pcs, bytes: a.slice(0, size) };
}

function normalizePlate(p) {
    if (!p || !p.type) fail("Missing plate.");
    const type = String(p.type).toUpperCase();
    if (type === "CMYK") {
        let n = String(p.name || "")
            .trim()
            .toLowerCase();
        const aliases = {
            c: "Cyan",
            cyan: "Cyan",
            m: "Magenta",
            magenta: "Magenta",
            y: "Yellow",
            yellow: "Yellow",
            k: "Black",
            black: "Black",
        };
        const name = aliases[n];
        if (!name)
            fail("CMYK plate name must be Cyan, Magenta, Yellow or Black.");
        const c = CMYK[name.toLowerCase()];
        return { type: "CMYK", name, cmyk: c.cmyk.slice() };
    }
    if (type === "SPOT") {
        const name = String(p.name || "").trim();
        if (!name) fail("Spot plate requires a name.");
        const c = Array.isArray(p.cmyk) ? p.cmyk.map(Number) : null;
        if (
            !c ||
            c.length !== 4 ||
            c.some((x) => !Number.isFinite(x) || x < 0 || x > 1)
        )
            fail("Spot plate requires cmyk:[C,M,Y,K], each in 0..1.");
        return { type: "SPOT", name, cmyk: c };
    }
    fail("Unknown plate type: " + p.type);
}

function fmtNum(v) {
    return String(Number(Number(v).toFixed(4)));
}

function latin1Bytes(s) {
    const o = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i) & 255;
    return o;
}

function streamObj(dict, data) {
    return [`${dict} /Length ${data.length} >>\nstream\n`, data, `\nendstream`];
}

// Separation tint transform: 1 input -> 4 outputs (DeviceCMYK alternate).
function makeType2(cmyk) {
    return `<< /FunctionType 2 /Domain [0 1] /Range [0 1 0 1 0 1 0 1] /C0 [0 0 0 0] /C1 [${cmyk.map(fmtNum).join(" ")}] /N 1 >>`;
}

// DeviceN tint transform (Type 4 PostScript calculator)
function makeType4DeviceN(colorants) {
    const N = colorants.length;
    let body = "";
    for (let c = 0; c < 4; c++) {
        const last = c === 3;
        if (!last) body += `${N} copy `;
        body += `${fmtNum(colorants[N - 1].cmyk[c])} mul 1 exch sub `;
        for (let i = N - 2; i >= 0; i--)
            body += `exch ${fmtNum(colorants[i].cmyk[c])} mul 1 exch sub mul `;
        body += `1 exch sub `;
        if (!last) body += `${N + 1} 1 roll `;
    }
    const code = latin1Bytes(`{ ${body.trim()} }`);
    const domain = Array.from({ length: N }, () => "0 1").join(" ");
    return streamObj(
        `<< /FunctionType 4 /Domain [${domain}] /Range [0 1 0 1 0 1 0 1]`,
        code,
    );
}

function xmpPacket() {
    return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="bitmapp:ns:meta/" x:xmptk="Bitmapp.cc">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about=""
 xmlns:xmp="http://ns.adobe.com/xap/1.0/"
 xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/"
 xmlns:dc="http://purl.org/dc/elements/1.1/"
 xmlns:pdf="http://ns.adobe.com/pdf/1.3/"
 xmlns:pdfxid="http://www.npes.org/pdfx/ns/id/"
 xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
<xmp:CreatorTool>Bitmapp.cc</xmp:CreatorTool>
<pdf:Producer>Bitmapp.cc</pdf:Producer>
<pdf:Trapped>False</pdf:Trapped>
<pdfxid:GTS_PDFXVersion>PDF/X-4</pdfxid:GTS_PDFXVersion>
<pdfxid:GTS_PDFXConformance>PDF/X-4</pdfxid:GTS_PDFXConformance>
</rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

class PDF {
    constructor() {
        this.objects = [];
    }
    add(body) {
        this.objects.push(body);
        return this.objects.length;
    }
    async build(rootId, infoId, metadataId, outputIntentId) {
        const enc = new TextEncoder();
        const chunks = [latin1Bytes("%PDF-1.6\n%\xE2\xE3\xCF\xD3\n")];
        const offsets = [0];
        let pos = chunks[0].length;
        const push = (u) => {
            chunks.push(u);
            pos += u.length;
        };
        for (let i = 0; i < this.objects.length; i++) {
            offsets.push(pos);
            push(latin1Bytes(`${i + 1} 0 obj\n`));
            const body = this.objects[i];
            const parts = Array.isArray(body) ? body : [body];
            for (const p of parts)
                push(typeof p === "string" ? latin1Bytes(p) : p);
            push(latin1Bytes(`\nendobj\n`));
        }
        const xref = pos;
        let x = `xref\n0 ${this.objects.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i < offsets.length; i++)
            x += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
        const idBytes = new Uint8Array(16);
        const seed = `${Date.now()}-${pos}-${this.objects.length}`;
        const seedBytes = enc.encode(seed);
        for (let i = 0; i < 16; i++)
            idBytes[i] = seedBytes[i % seedBytes.length] ^ ((i * 37) & 255);
        x += `trailer\n<< /Size ${this.objects.length + 1} /Root ${rootId} 0 R /Info ${infoId} 0 R /ID [${hexString(idBytes)} ${hexString(idBytes)}] >>\nstartxref\n${xref}\n%%EOF\n`;
        push(latin1Bytes(x));
        return new Blob(chunks, { type: "application/pdf" });
    }
}

async function generate(input) {
    if (
        !input ||
        !Number.isFinite(input.widthMm) ||
        !Number.isFinite(input.heightMm)
    )
        fail("widthMm and heightMm are required.");
    if (input.widthMm <= 0 || input.heightMm <= 0)
        fail("Page dimensions must be positive.");
    if (!Array.isArray(input.images) || !input.images.length)
        fail("At least one image is required.");
    if (!input.iccBlob) fail("iccBlob is required.");

    progress(2, "Reading ICC profile");
    const icc = validateICC(await readBytes(input.iccBlob));
    if (icc.colorSpace !== "CMYK") {
        fail(
            `The supplied ICC OutputIntent must be CMYK for this DeviceN/DeviceCMYK workflow (got ${icc.colorSpace}).`,
        );
    }

    const imgs = [];
    const colorants = [];
    const colorantMap = new Map();

    for (let i = 0; i < input.images.length; i++) {
        progress(
            5 + Math.round((i / input.images.length) * 30),
            `Reading CCITT ${i + 1}/${input.images.length}`,
        );
        const item = input.images[i];
        const raster = readCCITT(await readBytes(item.blob), input);
        const plate = normalizePlate(item.plate);
        const key = plate.name;
        if (!colorantMap.has(key)) {
            colorantMap.set(key, colorants.length);
            colorants.push(plate);
        }
        imgs.push({ ...raster, plateIndex: colorantMap.get(key), plate });
    }

    const W = imgs[0].width,
        H = imgs[0].height;
    for (const im of imgs)
        if (im.width !== W || im.height !== H)
            fail("All CCITT images must have identical pixel dimensions.");

    const ptPerMm = 72 / 25.4;
    const trimW = input.widthMm * ptPerMm,
        trimH = input.heightMm * ptPerMm;
    const bleed = Math.max(0, Number(input.bleedMm || 0)) * ptPerMm;
    const media = [0, 0, trimW + 2 * bleed, trimH + 2 * bleed];
    const trim = [bleed, bleed, bleed + trimW, bleed + trimH];
    const bleedBox = media;
    const art = trim;

    progress(40, "Building PDF objects");
    const pdf = new PDF();
    const enc = new TextEncoder();

    // ICC profile stream
    const iccId = pdf.add(
        streamObj(`<< /N 4 /Alternate /DeviceCMYK`, icc.bytes),
    );

    const outIntentId = pdf.add(
        `<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier ${pdfStr("Custom CMYK")} /Info ${pdfStr("Embedded CMYK ICC OutputIntent")} /DestOutputProfile ${iccId} 0 R >>`,
    );

    // Create a Separation color space for EVERY colorant to allow single-plate overprinting
    const sepIds = [];
    const sepEntries = [];
    for (let j = 0; j < colorants.length; j++) {
        const c = colorants[j];
        const fId = pdf.add(makeType2(c.cmyk));
        const sepId = pdf.add(
            `[ /Separation ${pdfName(c.name)} /DeviceCMYK ${fId} 0 R ]`,
        );
        sepIds.push(sepId);
        if (c.type === "SPOT") {
            sepEntries.push(`${pdfName(c.name)} ${sepId} 0 R`);
        }
    }

    // DeviceN tint transform (valid Type 4 function stream)
    const fnId = pdf.add(makeType4DeviceN(colorants));
    const names = colorants.map((c) => pdfName(c.name)).join(" ");

    const procNames = ["Cyan", "Magenta", "Yellow", "Black"];
    const procCount = colorants.filter((c) =>
        procNames.includes(c.name),
    ).length;
    const allProc = procCount === 4;
    const nchannel = procCount === 0 || allProc;
    const attrs = [];
    if (sepEntries.length)
        attrs.push(`/Colorants << ${sepEntries.join(" ")} >>`);
    if (allProc)
        attrs.push(
            `/Process << /ColorSpace /DeviceCMYK /Components [/Cyan /Magenta /Yellow /Black] >>`,
        );
    let attrDict = "";
    if (attrs.length)
        attrDict = ` << /Subtype ${nchannel ? "/NChannel" : "/DeviceN"} ${attrs.join(" ")} >>`;
    const devnId = pdf.add(
        `[ /DeviceN [ ${names} ] /DeviceCMYK ${fnId} 0 R${attrDict} ]`,
    );

    // ExtGState for real overprint
    //const gsId = pdf.add(`<< /Type /ExtGState /OP true /op true /OPM 1 >>`);
    const gsId = pdf.add(`<< /Type /ExtGState /OP true /op true /OPM 1 /BM /Multiply >>`);
    const maskIds = [];

    for (let i = 0; i < imgs.length; i++) {
        const im = imgs[i];
        const ids = [];
        for (let s = 0; s < im.strips.length; s++) {
            const st = im.strips[s];
            const decode = im.photometric === 1 ? "[1 0]" : "[0 1]";
            const dp = `<< /K 0 /Columns ${im.width} /Rows ${st.rows} /EndOfLine false /EncodedByteAlign false /EndOfBlock true >>`;
            const obj = streamObj(
                `<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${st.rows} /ImageMask true /BitsPerComponent 1 /Decode ${decode} /Filter /CCITTFaxDecode /DecodeParms ${dp}`,
                st.data,
            );
            ids.push(pdf.add(obj));
        }
        maskIds.push(ids);
    }

    // Content stream: paint each plate using its specific Separation color space
    const content = [];
    content.push("q");
    content.push(`/GSOP gs`);
    for (let i = 0; i < imgs.length; i++) {
        const im = imgs[i];
        const ci = im.plateIndex;
        content.push(`/CS_Sep_${ci} cs`);
        content.push(`1 scn`);
        let y = bleed + trimH;
        let rowsDone = 0;
        for (let s = 0; s < im.strips.length; s++) {
            const rows = im.strips[s].rows;
            const h = trimH * (rows / im.height);
            y -= h;
            const x = bleed,
                w = trimW;
            content.push(`q`);
            content.push(
                `${fmtNum(w)} 0 0 ${fmtNum(h)} ${fmtNum(x)} ${fmtNum(y)} cm`,
            );
            content.push(`/Im_${i}_${s} Do`);
            content.push(`Q`);
            rowsDone += rows;
        }
        if (rowsDone !== im.height) fail("Internal strip placement error.");
    }
    content.push("Q");
    const contentBytes = enc.encode(content.join("\n") + "\n");
    const contentId = pdf.add(streamObj(`<<`, contentBytes));

    const xobjects = [];
    for (let i = 0; i < imgs.length; i++)
        for (let s = 0; s < maskIds[i].length; s++)
            xobjects.push(`/Im_${i}_${s} ${maskIds[i][s]} 0 R`);

    const csList = [`/CS_DeviceN ${devnId} 0 R`];
    for (let j = 0; j < colorants.length; j++) {
        csList.push(`/CS_Sep_${j} ${sepIds[j]} 0 R`);
    }

    const resourcesId = pdf.add(
        `<< /ExtGState << /GSOP ${gsId} 0 R >> /ColorSpace << ${csList.join(" ")} >> /XObject << ${xobjects.join(" ")} >> >>`,
    );

    /*const pageId = pdf.add(
        `<< /Type /Page /Parent PAGEPARENT 0 R /Resources ${resourcesId} 0 R /MediaBox [${media.join(" ")}] /TrimBox [${trim.join(" ")}] /BleedBox [${bleedBox.join(" ")}] /ArtBox [${art.join(" ")}] /Contents ${contentId} 0 R >>`,
    );*/

    const pageId = pdf.add(
    `<< /Type /Page /Parent PAGEPARENT 0 R /Resources ${resourcesId} 0 R /Group << /Type /Group /S /Transparency /CS /DeviceCMYK >> /MediaBox [${media.join(" ")}] /TrimBox [${trim.join(" ")}] /BleedBox [${bleedBox.join(" ")}] /ArtBox [${art.join(" ")}] /Contents ${contentId} 0 R >>`,
);


    
    const pagesId = pdf.add(
        `<< /Type /Pages /Kids [${pageId} 0 R] /Count 1 >>`,
    );
    pdf.objects[pageId - 1] = pdf.objects[pageId - 1].replace(
        "PAGEPARENT",
        String(pagesId),
    );

    const metadataBytes = enc.encode(xmpPacket());
    const metadataId = pdf.add(
        streamObj(`<< /Type /Metadata /Subtype /XML`, metadataBytes),
    );

    const infoId = pdf.add(
        `<< /Title ${pdfStr("PDF/X-4 DeviceN plate document")} /Producer ${pdfStr("pdfx4-devicen-ccitt.worker.js")} /GTS_PDFXVersion ${pdfStr("PDF/X-4")} /Trapped /False >>`,
    );

    const catalogId = pdf.add(
        `<< /Type /Catalog /Pages ${pagesId} 0 R /Metadata ${metadataId} 0 R /OutputIntents [${outIntentId} 0 R] /PageMode /UseNone >>`,
    );

    progress(92, "Writing PDF");
    const blob = await pdf.build(catalogId, infoId, metadataId, outIntentId);
    progress(100, "Done");
    return blob;
}

self.onmessage = async (e) => {
    try {
        if (e.data && e.data.type === "generate") {
            const blob = await generate(e.data);
            self.postMessage({ type: "done", blob });
        }
    } catch (err) {
        self.postMessage({
            type: "error",
            message: err && err.message ? err.message : String(err),
        });
    }
};