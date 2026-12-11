#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

// RELAXATION STEP, ONE FRAGMENT PER SEED. SAME RULE AS THE WORKER:
//   NEW = OLD + (CENTROID - OLD) * 1.8 + RANDOM JITTER OF AMPLITUDE 10 / (ITERATION + 1)
// AND THE RADIUS OF THE CONE OF THE NEXT ITERATION, FROM THE EXTENT OF THE CELL THAT WAS JUST MEASURED.

uniform sampler2D seeds_in;
uniform sampler2D accum;
uniform int seed_tex_width;
uniform int seed_count;
uniform float iteration;
uniform float jitter_amplitude;  // IN SIMULATION PIXELS
uniform float random_salt;
uniform float relaxation;        // 1.8
uniform float min_cone_radius;
uniform float max_cone_radius;

out vec4 fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	ivec2 texel = ivec2(gl_FragCoord.xy);
	int index = texel.y * seed_tex_width + texel.x;
	vec4 seed = texelFetch(seeds_in, texel, 0);
	if (index >= seed_count) {
		fragColor = seed;
		return;
	}

	vec4 sums = texelFetch(accum, texel, 0);
	float mass = sums.z;                                   // SUM OF THE DARKNESS OF THE CELL
	vec2 to_centroid = (mass > 0.0) ? sums.xy / mass : vec2(0.0);

	vec2 jitter = (hash_2d_to_2d(vec2(float(index), iteration + random_salt)) - 0.5) * jitter_amplitude;
	vec2 move = to_centroid * relaxation + jitter;

	// THE NEW CELL CAN EXTEND BY THE DISPLACEMENT OF THE SEED AND OF ITS NEIGHBOURS
	float extent = sums.w;
	float cone_radius = (extent + 2.0 * length(move)) * 1.25 + 3.0;
	cone_radius = clamp(cone_radius, min_cone_radius, max_cone_radius);

	// MASS IS THAT OF THE CELL BEFORE THE MOVE, LIKE THE worker WHICH SENDS THE WEIGHTS OF THE PREVIOUS DIAGRAM
	fragColor = vec4(seed.xy + move, mass, cone_radius);
}
