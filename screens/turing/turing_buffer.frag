#version 300 es
precision mediump float;

// TURING PATTERN, SIMULATION STEP: ONE ITERATION OF A GRAY-SCOTT REACTION-DIFFUSION.
// THE RESULT IS STORED IN A FEEDBACK BUFFER: X = CONCENTRATION OF CHEMICAL A, Y = CONCENTRATION OF CHEMICAL B.
// THE IMAGE MODULATES THE FEED RATE AND THE KILL RATE, SO THE PATTERN DEPENDS ON THE GRAY LEVEL.
// SOURCES: https://www.shadertoy.com/view/MssyDf (POLYRHYTHM), https://www.shadertoy.com/view/XdfGDH (MRHARICOT)

uniform sampler2D image, feedback;
uniform float tick, continuity;
uniform float color_id;

in vec2 uv;
out vec4 fragColor;

/* {{ HELPER FUNCTIONS }} */

const float diffusion_rate_a = 1.0;
const float diffusion_rate_b = 0.2;

// 3 X 3 BLUR OF THE TWO CONCENTRATIONS AROUND THE CURRENT PIXEL.
// LEGACY BEHAVIOUR, KEPT ON PURPOSE: THE ORIGINAL CODE READ A 1-ELEMENT ARRAY (KERNEL[1]) WITH INDICES 0 TO 2.
// THE GL IMPLEMENTATION CLAMPS THOSE INDICES TO THE ONLY ELEMENT (0.5), SO EVERY TAP HAS THE SAME WEIGHT
// 0.5 * 0.5 = 0.25 AND THE TOTAL IS NORMALISED BY (3 * 0.5)^2. WRITTEN EXPLICITLY HERE INSTEAD OF RELYING ON IT.
vec2 blur_concentrations(vec2 pixel_step) {
	const float tap_weight = 0.25;
	const float weight_sum_squared = 2.25;

	vec2 weighted_sum = vec2(0.0);
	for (int column_offset = -1; column_offset <= 1; column_offset++) {
		for (int row_offset = -1; row_offset <= 1; row_offset++) {
			vec2 tap_uv = uv + vec2(float(column_offset), float(row_offset)) * pixel_step;
			weighted_sum += tap_weight * texture(feedback, tap_uv).xy;
		}
	}
	return weighted_sum / weight_sum_squared;
}

void main() {
	// RANGE OF FEED (F) AND KILL (K) RATES: "CONTINUITY" MOVES FROM SEPARATE SPOTS (0) TO CONNECTED STRIPES (1).
	float min_kill = 0.;
	float max_kill = 0.;
	float min_feed = 0.;
	float max_feed = 0.;

	if (continuity < 0.5) {
		min_kill = remap_range(continuity, 0., 0.5, 0.07, 0.06);
		max_kill = remap_range(continuity, 0., 0.5, 0.07, 0.08);
		min_feed = remap_range(continuity, 0., 0.5, 0.05, 0.07);
		max_feed = remap_range(continuity, 0., 0.5, 0.05, 0.07);
	} else {
		min_kill = remap_range(continuity, 0.5, 1., 0.06, 0.06);
		max_kill = remap_range(continuity, 0.5, 1., 0.08, 0.06);
		min_feed = remap_range(continuity, 0.5, 1., 0.07, 0.07);
		max_feed = remap_range(continuity, 0.5, 1., 0.07, 0.07);
	}

	float image_gray = texture(image, uv).r;

	vec3 new_state = vec3(0.0);
	if (tick < 1.) {
		// FIRST STEP: A EVERYWHERE, A FEW RANDOM SEEDS OF B.
		float seed_noise = hash_2d_to_2d(floor(gl_FragCoord.xy) + color_id * 0.1).x;
		float concentration_b_seed = step(.9, seed_noise);
		new_state = vec3(1., concentration_b_seed, 0);
	} else {
		vec2 concentration = texture(feedback, uv).xy;
		vec2 laplacian = blur_concentrations(1.0 / format) - concentration;

		float feed_rate = mix(min_feed, max_feed, 1. - image_gray);
		float kill_rate = mix(min_kill, max_kill, image_gray);

		float reaction = concentration.x * concentration.y * concentration.y;
		vec2 delta;
		delta.x = diffusion_rate_a * laplacian.x - reaction + feed_rate * (1.0 - concentration.x);
		delta.y = diffusion_rate_b * laplacian.y + reaction - (kill_rate + feed_rate) * concentration.y;

		new_state = vec3(clamp(concentration + delta, 0., 1.), 0.0);
	}

	fragColor = vec4(new_state, 1.0);
}
