#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

// VORONOI DIAGRAM BY CONES (AS IN SWINGLINE): EVERY SEED DRAWS A CONE WHOSE DEPTH IS THE DISTANCE TO THE SEED.
// THE DEPTH TEST KEEPS, FOR EACH PIXEL, THE NEAREST SEED, AND THE FRAGMENT SHADER WRITES ITS INDEX.
//
// TWO DIFFERENCES WITH SWINGLINE, WHICH DRAWS EVERY CONE ACROSS THE WHOLE IMAGE (N SEEDS x IMAGE AREA FRAGMENTS):
//   - THE CONE OF A SEED IS ONLY AS BIG AS ITS CELL (RADIUS MEASURED DURING THE PREVIOUS ITERATION, SEE THE UPDATE SHADER),
//   - ALL CONES USE THE SAME SLOPE (DEPTH = DISTANCE * depth_scale), WHICH IS WHAT MAKES THE DEPTH COMPARABLE BETWEEN SEEDS.
//
// THE CONE IS A POLYGON OF "segments" SIDES, DRAWN AS A TRIANGLE FAN (VERTEX 0 = APEX). THE POLYGON CIRCUMSCRIBES THE
// CIRCLE OF RADIUS seed.w, AND THE SLOPE IS CENTRED SO THAT THE DEPTH ERROR IS +/- (1 - cos(pi / segments)) / (1 + cos(...)).

uniform sampler2D seeds;      // (X, Y, MASS, CONE RADIUS) PER SEED, IN SIMULATION PIXELS
uniform int seed_tex_width;
uniform vec2 sim_size;
uniform float depth_scale;    // DEPTH PER PIXEL OF DISTANCE
uniform int segments;
uniform float cone_cos;       // cos(pi / segments)

flat out uint cell_id;

void main() {
	int id = gl_InstanceID;
	vec4 seed = texelFetch(seeds, ivec2(id % seed_tex_width, id / seed_tex_width), 0);

	vec2 position = seed.xy;
	float depth = 0.0;
	if (gl_VertexID > 0) {
		float angle = 6.28318530718 * float(gl_VertexID - 1) / float(segments);
		position += (seed.w / cone_cos) * vec2(cos(angle), sin(angle));
		depth = seed.w * depth_scale * 2.0 / (1.0 + cone_cos);
	}

	// DEPTH KEPT INSIDE (-0.99, 0.99) OF THE CLIP VOLUME
	gl_Position = vec4(position / sim_size * 2.0 - 1.0, depth * 1.98 - 0.99, 1.0);
	cell_id = uint(id);
}
