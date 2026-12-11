#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

// INITIAL SEEDS: SAME REJECTION SAMPLING AS THE WORKER (30 ATTEMPTS, ACCEPTED WITH A PROBABILITY EQUAL TO THE DARKNESS),
// BUT ONE FRAGMENT PER SEED. THE TARGET IS THE SEED TEXTURE: ONE TEXEL = ONE SEED = (X, Y, MASS, CONE RADIUS).

uniform sampler2D source_image;  // IMAGE AFTER THE LUT STEP (1 = WHITE)
uniform vec2 sim_size;           // SIZE OF THE SIMULATION GRID IN PIXELS
uniform int seed_tex_width;
uniform int seed_count;
uniform float random_salt;
uniform float mean_darkness;     // AVERAGE OF (1 - IMAGE), TO ESTIMATE THE SIZE OF THE FIRST CELLS

out vec4 fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	ivec2 texel = ivec2(gl_FragCoord.xy);
	int index = texel.y * seed_tex_width + texel.x;
	if (index >= seed_count) {
		fragColor = vec4(0.0);
		return;
	}

	vec2 position = vec2(0.0);
	float darkness = 0.0;
	for (int attempt = 0; attempt < 30; attempt++) {
		vec4 random = hash_4d_to_4d(vec4(float(index), float(attempt), random_salt, 17.0));
		position = floor(random.xy * sim_size) + 0.5;
		darkness = 1.0 - texture(source_image, position / sim_size).r;
		if (random.z < darkness) {
			break;
		}
	}

	// SEEDS ARE DRAWN WITH A DENSITY PROPORTIONAL TO THE DARKNESS, SO THE FIRST CELL OF A SEED HAS AN AREA OF ABOUT
	// (TOTAL DARKNESS) / (SEED COUNT * LOCAL DARKNESS). THE CONE IS 3 TIMES THE RADIUS OF THAT AREA.
	float image_area = sim_size.x * sim_size.y;
	float expected_area = mean_darkness * image_area / (float(seed_count) * max(darkness, 0.02));
	float cone_radius = 3.0 * sqrt(expected_area / 3.14159265) + 3.0;

	fragColor = vec4(position, 0.0, min(cone_radius, length(sim_size)));
}
