#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

// LARGEST MASS OF THE SEEDS (THEREFORE THE LARGEST DOT): ONE POINT PER SEED, ALL ON THE SAME PIXEL OF A 1 x 1 TARGET,
// COMBINED WITH THE MAX BLEND EQUATION. RUN ONCE WHEN THE DIAGRAM IS FINISHED.
uniform sampler2D seeds;      // (X, Y, MASS, CONE RADIUS) PER SEED
uniform int seed_tex_width;
flat out float mass;

void main() {
	int id = gl_VertexID;
	mass = texelFetch(seeds, ivec2(id % seed_tex_width, id / seed_tex_width), 0).z;
	gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
	gl_PointSize = 1.0;
}
