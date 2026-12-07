// EXACT DIFFUSION STAGE FOR THE GPU ANALYSIS VARIANT.
// FREQUENCY/GABOR PARAMETERS ARE COMPUTED ON GPU; THIS WORKER ONLY REPRODUCES THE
// SEQUENTIAL ERROR-DIFFUSION TRAVERSAL FROM STRUCTURE_AWARE.C.

const PI = Math.PI;
const SQRT2 = Math.SQRT2;
const MIN_TONE = 0.0;
const MAX_TONE = 1.0;
const MID_TONE = (MAX_TONE + MIN_TONE) / 2;
const MAX_CONTRAST = (MAX_TONE - MIN_TONE) / 2;

const NUM_TONE = 256;
const NUM_CONTRAST = 128;
const NUM_VARIANCE = 256;
const NUM_ANISOTROPY = 256;
const DIFFUSION_FILTER_HALFLENGTH = 2;
const DIFFUSION_FILTER_LENGTH = 2 * DIFFUSION_FILTER_HALFLENGTH + 1;
const COS_45 = SQRT2 / 2;
const SIN_45 = SQRT2 / 2;
const COS_135 = -SQRT2 / 2;
const SIN_135 = SQRT2 / 2;

const calib_cache = {};
function calib_module(path) {
	if (calib_cache[path] == undefined) {
		calib_cache[path] = import(path);
	}
	return calib_cache[path];
}

function build_gaussian(min_sigma, max_sigma, min_a, max_a) {
	const min_variance = min_sigma * min_sigma;
	const max_variance = max_sigma * max_sigma;
	const out = new Float32Array(NUM_VARIANCE * NUM_ANISOTROPY * DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH);
	const vals = new Float32Array(DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH);
	let o = 0;
	for (let iv = 0; iv < NUM_VARIANCE; iv++) {
		const variance = min_variance + iv * (max_variance - min_variance) / (NUM_VARIANCE - 1);
		for (let ia = 0; ia < NUM_ANISOTROPY; ia++) {
			const anisotropy = min_a + ia * (max_a - min_a) / (NUM_ANISOTROPY - 1);
			let sum = 0;
			for (let i = 0; i < DIFFUSION_FILTER_LENGTH; i++) {
				const x = i - DIFFUSION_FILTER_HALFLENGTH;
				for (let j = 0; j < DIFFUSION_FILTER_LENGTH; j++) {
					const y = j - DIFFUSION_FILTER_HALFLENGTH;
					const u = (x * COS_45 + y * SIN_45) * anisotropy;
					const v = (x * COS_135 + y * SIN_135) / anisotropy;
					const val = Math.exp(-(u * u + v * v) / (2 * variance));
					vals[i * DIFFUSION_FILTER_LENGTH + j] = val;
					sum += val;
				}
			}
			const scale = 2 / (sum - 1);
			for (let t = 0; t < DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH; t++) {
				out[o++] = vals[t] * scale;
			}
		}
	}
	return out;
}

function build_standard(coeff, noise_intensity) {
	const filter = new Float32Array(NUM_TONE * DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH);
	const noise = new Float32Array(NUM_TONE);
	const c = DIFFUSION_FILTER_HALFLENGTH;
	for (let tone = 0; tone < NUM_TONE; tone++) {
		const o = tone * DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH;
		for (let i = 0; i < DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH; i++) filter[o + i] = 0;
		const lookup = tone * 4;
		filter[o + (c + 1) * DIFFUSION_FILTER_LENGTH + (c - 1)] = coeff[lookup];
		filter[o + (c + 1) * DIFFUSION_FILTER_LENGTH + c] = coeff[lookup + 1];
		filter[o + (c + 1) * DIFFUSION_FILTER_LENGTH + (c + 1)] = coeff[lookup + 2];
		filter[o + c * DIFFUSION_FILTER_LENGTH + (c + 1)] = coeff[lookup + 3];
		noise[tone] = noise_intensity[tone];
	}
	return { filter: filter, noise: noise };
}

function img_index(img, x, y) {
	return (x + img.p) * img.step + (y + img.p);
}

function make_image(width, height, p) {
	const step = height + 2 * p;
	const alloc_w = width + 2 * p;
	return {
		width: width,
		height: height,
		p: p,
		step: step,
		alloc_w: alloc_w,
		data: new Float32Array(alloc_w * step),
		err: new Float32Array(alloc_w * step)
	};
}

function iterate_traversal(tr) {
	tr.x += tr.direction;
	tr.y -= tr.direction;
	if (tr.x >= tr.width) {
		tr.x--;
		tr.y += 2;
		tr.direction *= -1;
	} else if (tr.y >= tr.height) {
		tr.y--;
		tr.x += 2;
		tr.direction *= -1;
	} else if (tr.x < 0) {
		tr.x++;
		tr.direction *= -1;
	} else if (tr.y < 0) {
		tr.y++;
		tr.direction *= -1;
	}
	return ++tr.count;
}

async function process_job(data) {
	const tone = data.tone;
	const params = data.params;
	const width = data.width;
	const height = data.height;
	const settings = data.settings || {};
	const K = settings.analysis === 4 || settings.analysis === 16 ? settings.analysis : 8;
	const noise_scale = typeof settings.noise === 'number' ? settings.noise : 1;

	const [std_module, ker_module] = await Promise.all([
		calib_module('./calib/std.js'),
		calib_module('./calib/ker' + K + '.js')
	]);
	const std = std_module.floats;
	const ker = ker_module.floats;
	const half = K / 2;
	const min_sigma = ker[3];
	const max_sigma = ker[4];
	const min_a = ker[5];
	const max_a = ker[6];
	const calib = ker.subarray(7);
	const std_coeff = std.subarray(0, NUM_TONE * 4);
	const std_noise = std.subarray(NUM_TONE * 4, NUM_TONE * 4 + NUM_TONE);

	const gaussian = build_gaussian(min_sigma, max_sigma, min_a, max_a);
	const standard = build_standard(std_coeff, std_noise);
	const min_variance = min_sigma * min_sigma;
	const max_variance = max_sigma * max_sigma;
	const p = (K >= 11 && K >= DIFFUSION_FILTER_LENGTH) ? K / 2 : DIFFUSION_FILTER_HALFLENGTH;
	const img = make_image(width, height, p);

	for (let x = 0; x < width; x++) {
		for (let y = 0; y < height; y++) {
			img.data[img_index(img, x, y)] = tone[x + y * width];
		}
	}

	const dest = new Uint8Array(width * height);
	const tr = { x: 0, y: 0, direction: 1, width: width, height: height, count: -width * height };
	const total = width * height;
	const progress_step = Math.max(1, Math.floor(total / 200));
	let processed = 0;

	do {
		const x = tr.x;
		const y = tr.y;
		const ii = img_index(img, x, y);
		const tone_v = img.data[ii];
		const err_tone = img.err[ii];
		const pi = (x + y * width) * 4;
		const fx = Math.round(params[pi]);
		const fy = Math.round(params[pi + 1]);
		const contrast = params[pi + 2];
		const gabor_threshold = params[pi + 3];

		const i_contrast = Math.min(NUM_CONTRAST - 1, Math.max(0, Math.round(contrast * (NUM_CONTRAST - 1) / MAX_CONTRAST)));
		const cal_offset = (((fx * (half + 1) + fy) * NUM_CONTRAST) + i_contrast) * 4;
		const beta = calib[cal_offset];
		const sigma = calib[cal_offset + 1];
		const anisotropy = calib[cal_offset + 2];
		const w = calib[cal_offset + 3];

		const i_tone = Math.min(NUM_TONE - 1, Math.max(0, Math.round(tone_v * (NUM_TONE - 1) / (MAX_TONE - MIN_TONE))));
		const noise_threshold = std_noise[i_tone] * noise_scale * (Math.random() - 0.5);
		const modulated_threshold = beta * gabor_threshold + w * noise_threshold;

		const variance = sigma * sigma;
		let i_variance = Math.round((variance - min_variance) * (NUM_VARIANCE - 1) / (max_variance - min_variance));
		i_variance = Math.min(NUM_VARIANCE - 1, Math.max(0, i_variance));
		let i_anisotropy = Math.round((anisotropy - min_a) * (NUM_ANISOTROPY - 1) / (max_a - min_a));
		i_anisotropy = Math.min(NUM_ANISOTROPY - 1, Math.max(0, i_anisotropy));
		const gaussian_offset = (i_variance * NUM_ANISOTROPY + i_anisotropy) * DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH;
		const standard_offset = i_tone * DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH;

		for (let t = 0; t < DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH; t++) {
			S_diff[t] = (1 - w) * gaussian[gaussian_offset + t] + w * standard.filter[standard_offset + t];
		}
		if (tr.direction < 0) {
			for (let i = 0; i < DIFFUSION_FILTER_LENGTH; i++) {
				for (let j = 0; j < DIFFUSION_FILTER_LENGTH; j++) {
					S_aligned[i * DIFFUSION_FILTER_LENGTH + j] = S_diff[j * DIFFUSION_FILTER_LENGTH + i];
				}
			}
		} else {
			S_aligned.set(S_diff);
		}

		const corrected = tone_v + err_tone;
		const out_gray = corrected + modulated_threshold < MID_TONE ? MIN_TONE : MAX_TONE;
		const new_err = corrected - out_gray;
		img.err[ii] = new_err;

		const ex = x - DIFFUSION_FILTER_HALFLENGTH;
		const ey = y - DIFFUSION_FILTER_HALFLENGTH;
		for (let i = 0; i < DIFFUSION_FILTER_LENGTH; i++) {
			const sx = ex + i;
			for (let j = 0; j < DIFFUSION_FILTER_LENGTH; j++) {
				const sy = ey + j;
				img.err[img_index(img, sx, sy)] += new_err * S_aligned[i * DIFFUSION_FILTER_LENGTH + j];
			}
		}

		dest[x + y * width] = out_gray < MID_TONE ? 255 : 0;

		processed++;
		if (processed % progress_step === 0) {
			postMessage({ type: "in_progress", progress: processed, total: total });
		}
	} while (iterate_traversal(tr));

	postMessage({ type: "done", array: dest, width: width, height: height }, [dest.buffer]);
}

const S_diff = new Float32Array(DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH);
const S_aligned = new Float32Array(DIFFUSION_FILTER_LENGTH * DIFFUSION_FILTER_LENGTH);

self.onmessage = function (event) {
	process_job(event.data).catch((err) => {
		postMessage({ type: "error", message: String(err && err.stack ? err.stack : err) });
	});
};
