#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;

// CENTROID ACCUMULATION BY SCATTER. ONE POINT PER PIXEL OF THE SIMULATION GRID (NO VERTEX BUFFER: gl_VertexID IS THE PIXEL).
// EACH POINT IS DRAWN INTO THE TEXEL OF ITS CELL AND ADDED TO IT WITH BLENDING:
//   RGB = SUM OF (darkness * offset to the seed, darkness)   ALPHA = MAXIMUM DISTANCE TO THE SEED (MAX BLENDING)
// SWINGLINE DOES THIS WITH ONE FRAGMENT PER (CELL, ROW) THAT LOOPS OVER THE WHOLE ROW: N x WIDTH x HEIGHT TEXTURE FETCHES.
// HERE THE COST IS ONE FETCH PER PIXEL, WHATEVER THE NUMBER OF SEEDS.

uniform usampler2D cell_ids;
uniform sampler2D seeds;
uniform sampler2D source_image;
uniform ivec2 sim_size_i;
uniform int seed_tex_width;
uniform ivec2 accum_size;

flat out vec4 payload;

void main() {
	ivec2 pixel = ivec2(gl_VertexID % sim_size_i.x, gl_VertexID / sim_size_i.x);
	uint id = texelFetch(cell_ids, pixel, 0).r;

	if (id == 0xFFFFFFFFu) {
		// PIXEL NOT REACHED BY ANY CONE: OUTSIDE OF THE CLIP VOLUME, NOTHING IS DRAWN
		payload = vec4(0.0);
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 1.0;
		return;
	}

	ivec2 cell = ivec2(int(id) % seed_tex_width, int(id) / seed_tex_width);
	vec2 seed_position = texelFetch(seeds, cell, 0).xy;
	vec2 centre = vec2(pixel) + 0.5;
	vec2 offset = centre - seed_position;   // RELATIVE TO THE SEED: KEEPS THE SUMS ACCURATE IN FLOAT32
	float darkness = 1.0 - texture(source_image, centre / vec2(sim_size_i)).r;

	payload = vec4(offset * darkness, darkness, length(offset));
	gl_Position = vec4((vec2(cell) + 0.5) / vec2(accum_size) * 2.0 - 1.0, 0.0, 1.0);
	gl_PointSize = 1.0;
}
