#version 300 es
precision highp float;

// DIRECT BINARY SEARCH (DBS) SIMULATION STEP.
// FAITHFUL PORT OF libdither dither_dbs.c, PARALLELIZED BY 13x13 PHASES.
// CENTERS OF ONE PHASE ARE 13 PX APART, SO THEIR 13x13 CEP UPDATE REGIONS
// NEVER OVERLAP: THE PASS IS EQUIVALENT TO THE SEQUENTIAL SWEEP.
//
// FEEDBACK BUFFER CHANNELS:
//   R = DST COUNTER (INTEGER-VALUED FLOAT; WHITE OUTPUT IFF == 1)
//   G = CEP = CROSS-CORRELATION OF (DST - TARGET) WITH CPP
//   B = TARGET LINEARIZED GRAY VALUE I

uniform sampler2D image;
uniform sampler2D feedback;
uniform sampler2D dbs_cpp_tex; // 13x13 gaussian autocorrelation kernel, half = 6

uniform float tick;
uniform float color_id;
uniform vec2 dbs_phase;

in vec2 uv;
out vec4 fragColor;

/* {{ HELPER FUNCTIONS }} */

const int CPP_R = 6;

float get_cpp(ivec2 d) {
	return texelFetch(dbs_cpp_tex, d + ivec2(CPP_R), 0).r;
}

// Interleaved Gradient Noise (Jorge Jimenez) - propriétés spectrales de bruit bleu
float interleaved_gradient_noise(vec2 p, float seed) {
	vec2 offset = vec2(seed * 23.14, seed * 41.73);
	vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
	return fract(magic.z * fract(dot(p + offset, magic.xy)));
}

void main() {
	ivec2 px = ivec2(floor(gl_FragCoord.xy));
	ivec2 res = ivec2(format);

	// --- TICK 0: INITIALISATION (BRUIT BLEU IGN, DÉCORRÉLÉ PAR CANAL) ---
	if (tick < 0.5) {
		float target_gray = texture(image, uv).r;
		float bn = interleaved_gradient_noise(vec2(px), color_id);
		float d_init = step(bn, target_gray);

		fragColor = vec4(d_init, 0.0, target_gray, 1.0);
		return;
	}

	// --- TICK 1: CEP INITIAL = CPP (*) (DST - IMG), ZÉRO HORS IMAGE (conv2d 'full') ---
	if (tick < 1.5) {
		vec4 self = texelFetch(feedback, px, 0);
		float acc = 0.0;
		for (int dy = -CPP_R; dy <= CPP_R; dy++) {
			for (int dx = -CPP_R; dx <= CPP_R; dx++) {
				ivec2 np = px + ivec2(dx, dy);
				if (np.x >= 0 && np.y >= 0 && np.x < res.x && np.y < res.y) {
					vec4 nst = texelFetch(feedback, np, 0);
					acc += get_cpp(ivec2(dx, dy)) * (nst.r - nst.b);
				}
			}
		}
		fragColor = vec4(self.r, acc, self.b, 1.0);
		return;
	}

	// --- TICK >= 2: DBS ITERATION (GATHER PAR PHASE 13x13) ---
	vec4 self = texelFetch(feedback, px, 0);
	float d_curr = self.r;
	float e_curr = self.g;

	// CENTRE DE PHASE COUVRANT CE PIXEL (SON CARRÉ DE SUPPORT 13x13 LE CONTIENT).
	// rel = px - p0 ∈ [-6, 6] TOUJOURS.
	vec2 fpx = vec2(px);
	vec2 p0f = dbs_phase + 13.0 * floor((fpx - dbs_phase + 6.5) / 13.0);
	ivec2 p0 = ivec2(p0f);
	if (p0.x < 0 || p0.y < 0 || p0.x >= res.x || p0.y >= res.y) {
		fragColor = self;
		return;
	}

	vec4 st0 = texelFetch(feedback, p0, 0);
	float d0 = st0.r;
	float e0 = st0.g;
	float a0 = (d0 == 1.0) ? -1.0 : 1.0;
	float c0 = get_cpp(ivec2(0, 0));

	// Candidat centre (toggle) : a1 = 0 -> eps = cpp0 + 2*a0*cep[p0]
	float best_de = c0 + 2.0 * a0 * e0;
	int best_op = 0; // 0 = toggle, 1 = swap
	ivec2 best_p1 = p0;

	// Candidats swaps (C : voisinage +/-1)
	for (int dy = -1; dy <= 1; dy++) {
		for (int dx = -1; dx <= 1; dx++) {
			if (dx == 0 && dy == 0) continue;

			ivec2 p1 = p0 + ivec2(dx, dy);
			if (p1.x < 0 || p1.y < 0 || p1.x >= res.x || p1.y >= res.y) continue;

			vec4 st1 = texelFetch(feedback, p1, 0);
			if (abs(st0.r - st1.r) < 0.5) continue; // dst[p1] == dst[p0] -> pas de swap

			float c_dist = get_cpp(ivec2(dx, dy));
			// eps = 2*cpp0 - 2*cpp[d] + 2*a0*(cep[p0] - cep[p1])
			float de = 2.0 * c0 - 2.0 * c_dist + 2.0 * a0 * (e0 - st1.g);
			if (de < best_de) {
				best_de = de;
				best_op = 1;
				best_p1 = p1;
			}
		}
	}

	// Application : cep[q] += a0c*cpp[q-p0] (+ a1c*cpp[q-p1]) ; dst[p0] += a0c, dst[p1] += a1c
	if (best_de < 0.0) {
		float a0c = a0;
		float a1c = (best_op == 1) ? -a0 : 0.0;

		ivec2 rel0 = px - p0; // toujours dans [-6, 6] par construction
		e_curr += a0c * get_cpp(rel0);
		if (px == p0) {
			d_curr += a0c;
		}

		if (best_op == 1) {
			ivec2 rel1 = px - best_p1;
			if (abs(rel1.x) <= CPP_R && abs(rel1.y) <= CPP_R) {
				e_curr += a1c * get_cpp(rel1);
			}
			if (px == best_p1) {
				d_curr += a1c;
			}
		}
	}

	fragColor = vec4(d_curr, e_curr, self.b, 1.0);
}
