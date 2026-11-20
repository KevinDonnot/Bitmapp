
onmessage = function(o) {

    // javascript equivalent of python functions
    const range = (w) => [...Array(w).keys()]
    const repeat = (w, v) => Array(w).fill(v)
    const matrix = (w,h,v) => Array(h).fill(Array(w).fill(v))
    const getI = (x,y,w) => (x + y * w)
    const setI = (x,y,w) => (x + y * w)
    const range2 = (start, stop, step) => {
        let a = [];
        let i = start;
        while (i != stop) {
            a.push(i);
            i += step;
        }
        return a;
    }

    function rangexy(tx, ty) {
        const coords = [];
        for (let j = 0; j < ty; j++) {
            for (let i = 0; i < tx; i++) {
                coords.push([i, j]);
            }
        }
        return coords;
    }

    // Seeded random generator (mulberry32)
    function mulberry32(seed) {
        return function() {
            let t = seed += 0x6D2B79F5;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        }
    }

    //DIFF_EVEN33
    const diff = [
        [1/9, 1/9, 1/9],
        [1/9, 1/9, 1/9],
        [1/9, 1/9, 1/9]];

    //SQUARES33
    const tiles = [
      [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
      [[1, 0, 0], [0, 0, 0], [0, 0, 0]],
      [[0, 1, 0], [0, 0, 0], [0, 0, 0]],
      [[0, 0, 1], [0, 0, 0], [0, 0, 0]],
      [[0, 0, 0], [1, 0, 0], [0, 0, 0]],
      [[0, 0, 0], [0, 1, 0], [0, 0, 0]],
      [[0, 0, 0], [0, 0, 1], [0, 0, 0]],
      [[0, 0, 0], [0, 0, 0], [1, 0, 0]],
      [[0, 0, 0], [0, 0, 0], [0, 1, 0]],
      [[0, 0, 0], [0, 0, 0], [0, 0, 1]],
      [[1, 1, 0], [1, 1, 0], [0, 0, 0]],
      [[0, 1, 1], [0, 1, 1], [0, 0, 0]],
      [[0, 0, 0], [1, 1, 0], [1, 1, 0]],
      [[0, 0, 0], [0, 1, 1], [0, 1, 1]],
      [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
    ];

    // SIERRA MATRIX
    let mat = 
            [[    0,    0,   -1, 5/32, 3/32],
             [ 2/32, 4/32, 5/32, 4/32, 2/32],
             [    0, 2/32, 3/32, 2/32,    0]];


    let random = mulberry32(0);

    let src = o.data.array;
    let w = o.data.width;
    let h = o.data.height;
    let settings = o.data.settings;
    let dest = new Uint8Array(w*h);
    let serpentine = true;

    const ntiles = tiles.length;
    const ty = tiles[0].length;
    const tx = tiles[0][0].length;
    const cur = matrix(tx, ty, 0.0);
    const lines = mat.length;
    const rows = mat[0].length;
    const offset = mat[0].indexOf(-1);
    const ey = matrix(w + rows - 1, lines, 0.0);

    let width_range = range(w);
    let serp_range = range2(w - 1, -1, -1);

    for (let y=0; y<h; y++) {
        let ex = repeat(rows-offset,0);
        let xrange = width_range;

        if (serpentine && (y & 1 == 1)) {
            xrange = serp_range;
        }

        for (let xr = 0; xr < w; ++xr) {
            // Get block value
            let x = xrange[xr];
            for (const [i, j] of rangexy(tx, ty)) {
                const e = ex[0] + ey[0][x + offset];
                cur[j][i] = (src[getI(x*tx+i, y*ty+j, w)]/255 + diff[j][i] * e);
            }

            // Compute closest block and associated error
            let dist = tx * ty;
            let error = 0;
            let best = 0;

            for (let n = 0; n < ntiles; n++) {
                let e = 0;
                let d1 = 0;
                let d2 = random() / 1000;
                for (const [i, j] of rangexy(tx, ty)) {
                    const diffVal = cur[j][i] - tiles[n][j][i];
                    e += diffVal;
                    d1 += diff[j][i] * diffVal;
                    d2 += diff[j][i] * Math.abs(diffVal);
                }
                let d = Math.abs(d1) + d2 / 1000;
                if (d < dist) {
                    dist = d;
                    error = e;
                    best = n;
                }
            }

            // Set pixel
            for (const [i, j] of rangexy(tx, ty)) {
                dest[setI(x*tx+i, y*ty+j, w)] = tiles[best][j][i];
            }

            // Propagate first line of error
            for (let dx = 0; dx < rows - offset - 2; dx++) {
                ex[dx] = ex[dx + 1] + error * mat[0][offset + 1 + dx];
            }
            ex[rows - offset - 2] = error * mat[0][rows - 1];

            // Propagate next lines
            if (serpentine && (y & 1)) {
                for (let dy = 1; dy < lines; dy++) {
                    for (let dx = 0; dx < rows; dx++) {
                        ey[dy][x + dx] += error * mat[dy][rows - 1 - dx];
                    }
                }
            } else {
                for (let dy = 1; dy < lines; dy++) {
                    for (let dx = 0; dx < rows; dx++) {
                        ey[dy][x + dx] += error * mat[dy][dx];
                    }
                }
            }
        }

        for (let dy = 0; dy < lines - 1; dy++) {
            ey[dy] = ey[dy + 1];
        }

        ey[lines - 1] = repeat(w + rows - 1, 0)

        if (y % 100 == 0) {
            postMessage({
                type:"in_progress",
                progress: y,
                total: h
            });
        }
    }
    
    for (let i = 0; i < dest.length; i++) {
        dest[i] *= 255;
    }
    
    postMessage({
        type:"done",
        array: dest,
        width: w,
        height: h,
    });
    //clearInterval(progress_update);
}