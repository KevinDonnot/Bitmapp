#version 300 es
precision highp float;

// STRUCTURE-AWARE LOCAL FREQUENCY ANALYSIS (GPU PORT, FFT VARIANT 8).
// MRT: ATTACHMENT 0 = PARAMS (FX, FY, CONTRAST, GABOR), ATTACHMENT 1 = TONE.

in vec2 uv;
layout(location = 0) out vec4 params;
layout(location = 1) out vec4 tone_out;

uniform sampler2D image;
uniform sampler2D window_tex;
uniform sampler2D fft_roots;
uniform sampler2D gabor;
uniform float u_fb_w;
uniform float u_fb_h;

const int K = 8;
const int HALF = 4;
const int BITS = 3;
const int MAXK = 16;
const float PI = 3.14159265358979323846;
const float TWO_PI = 6.28318530717958647692;

float win_raw[MAXK * MAXK];
float re[MAXK * MAXK];
float im[MAXK * MAXK];
float tr[MAXK];
float ti[MAXK];

#define FFT_BLOCK(R, I) { \
	for (int fi = 0; fi < K; fi++) { \
		int fr = 0; \
		int fx = fi; \
		for (int fb = 0; fb < BITS; fb++) { \
			if ((fx & (1 << fb)) != 0) fr |= 1 << (BITS - 1 - fb); \
		} \
		if (fr > fi) { \
			float tmp = R[fi]; R[fi] = R[fr]; R[fr] = tmp; \
			tmp = I[fi]; I[fi] = I[fr]; I[fr] = tmp; \
		} \
	} \
	for (int sl = 2; sl <= K; sl <<= 1) { \
		int sh = sl >> 1; \
		int step = K / sl; \
		for (int si = 0; si < K; si += sl) { \
			for (int sk = 0; sk < sh; sk++) { \
				int stw = sk * step; \
				vec2 sw = texelFetch(fft_roots, ivec2(stw, 0), 0).rg; \
				int sa = si + sk; \
				int sb = si + sk + sh; \
				float sbr = R[sb]; \
				float sbi = I[sb]; \
				float str_ = sbr * sw.x - sbi * sw.y; \
				float sti_ = sbr * sw.y + sbi * sw.x; \
				R[sb] = R[sa] - str_; \
				I[sb] = I[sa] - sti_; \
				R[sa] += str_; \
				I[sa] += sti_; \
			} \
		} \
	} \
}

ivec2 mirror_px(ivec2 p, ivec2 size) {
	p.x = p.x < 0 ? -p.x : (p.x >= size.x ? 2 * (size.x - 1) - p.x : p.x);
	p.y = p.y < 0 ? -p.y : (p.y >= size.y ? 2 * (size.y - 1) - p.y : p.y);
	return clamp(p, ivec2(0, 0), size - ivec2(1, 1));
}

float tone_at(ivec2 p) {
	vec2 fb_size = vec2(u_fb_w, u_fb_h);
	p = mirror_px(p, ivec2(fb_size));
	float v = texture(image, (vec2(p) + 0.5) / fb_size).r;
	v = floor(v * 255.0 + 0.5) / 255.0;
	return 1.0 - v;
}

void main() {
	ivec2 center = ivec2(gl_FragCoord.xy);

	for (int i = 0; i < K; i++) {
		for (int j = 0; j < K; j++) {
			ivec2 sp = center + ivec2(i - HALF, j - HALF);
			float v = tone_at(sp);
			int idx = i * K + j;
			win_raw[idx] = v;
			vec4 w = texelFetch(window_tex, ivec2(j, i), 0);
			re[idx] = v * w.r;
			im[idx] = 0.0;
		}
	}

	for (int i = 0; i < K; i++) {
		for (int j = 0; j < K; j++) {
			tr[j] = re[i * K + j];
			ti[j] = im[i * K + j];
		}
		FFT_BLOCK(tr, ti)
		for (int j = 0; j < K; j++) {
			re[i * K + j] = tr[j];
			im[i * K + j] = ti[j];
		}
	}

	for (int j = 0; j < K; j++) {
		for (int i = 0; i < K; i++) {
			tr[i] = re[i * K + j];
			ti[i] = im[i * K + j];
		}
		FFT_BLOCK(tr, ti)
		for (int i = 0; i < K; i++) {
			re[i * K + j] = tr[i];
			im[i * K + j] = ti[i];
		}
	}

	float max_val = -1e30;
	int fx = 0;
	int fy = 0;
	for (int i = 0; i < K; i++) {
		for (int j = 0; j <= HALF; j++) {
			int idx = i * K + j;
			float rr = re[idx];
			float ii = im[idx];
			float spec = texelFetch(window_tex, ivec2(j, i), 0).g;
			float val = log(1.0 + sqrt(rr * rr + ii * ii)) * spec;
			if (val > max_val) {
				max_val = val;
				fx = i;
				fy = j;
			}
		}
	}

	int xs = fx < HALF ? fx : fx - K;
	float frequency = sqrt(float(xs * xs + fy * fy)) * TWO_PI / float(K);
	float period = frequency <= 0.0 ? 1e30 : TWO_PI / frequency;
	float half_period = period * 0.5;
	float half_range = ceil(half_period);
	float start_f = half_range < float(HALF) ? float(HALF) - half_range : 0.0;
	float end_f = half_range + 1.0 < float(HALF) ? float(HALF) + half_range + 1.0 : float(K);
	float limit = half_period * half_period;
	int is = int(start_f);
	int ie = int(end_f);

	float min_v = 1e30;
	float max_v = -1e30;
	for (int i = is; i < ie; i++) {
		for (int j = is; j < ie; j++) {
			int xw = i - HALF;
			int yw = j - HALF;
			if (float(xw * xw + yw * yw) <= limit) {
				float v = win_raw[i * K + j];
				min_v = min(min_v, v);
				max_v = max(max_v, v);
			}
		}
	}
	if (min_v > max_v) {
		min_v = 0.0;
		max_v = 0.0;
	}
	float contrast = (max_v - min_v) * 0.5;

	int filter_index = fx * (HALF + 1) + fy;
	int gabor_base = filter_index * 121;
	float gabor_sum = 0.0;
	for (int a = 0; a < 11; a++) {
		for (int b = 0; b < 11; b++) {
			int gidx = gabor_base + a * 11 + b;
			float coeff = texelFetch(gabor, ivec2(gidx % 256, gidx / 256), 0).r;
			gabor_sum += tone_at(center + ivec2(a - 5, b - 5)) * coeff;
		}
	}

	params = vec4(float(fx), float(fy), contrast, gabor_sum);
	tone_out = vec4(tone_at(center), 0.0, 0.0, 1.0);
}
