#version 300 es
precision mediump float;

// BEN-DAY SCREEN: ROUND DOTS ON A HEXAGONAL GRID.
// RANDOMNESS_POSITION (0..1) RANDOMLY DISPLACES THE CENTRE OF EVERY DOT.
// GRID MATHS: https://www.shadertoy.com/view/fXK3W1 AND https://www.shadertoy.com/view/dtySDy

uniform sampler2D image;
uniform float ruling, randomness_position;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

// HEXAGONAL GRID IN "CUBE" COORDINATES (X + Y + Z = 0).

// CUBE COORDINATES OF THE CENTRE OF THE HEXAGONAL CELL THAT CONTAINS THE POINT.
vec3 hex_round(vec3 cube_coord) {
	vec3 cell = floor((floor(cube_coord - cube_coord.yzx) - floor(cube_coord.zxy - cube_coord)) / 3.0 + 0.5);
	return vec3(cell.xy, -cell.x - cell.y);
}

// RANDOM DISPLACEMENT OF A CELL CENTRE, UNIFORMLY SPREAD INSIDE THE CELL.
vec3 random_hex_offset(vec4 seed) {
	vec2 random_xy = 3.0 * hash_4d_to_4d(seed).xy;
	vec3 random_point = vec3(random_xy, -random_xy.x - random_xy.y);
	return random_point - hex_round(random_point);
}

// SQUARED DISTANCE FROM A POINT TO THE NEAREST HEXAGONAL CELL CENTRE.
// POSITION_JITTER SCALES THE RANDOM DISPLACEMENT OF THE CENTRES (0 = REGULAR LATTICE).
float nearest_hex_center_distance_sq(vec3 cube_coord, float position_jitter) {
	// HASH INPUTS OF THE LEGACY IMPLEMENTATION, KEPT AS THEY ARE SO THE PATTERN DOES NOT CHANGE.
	// (MOD() BY A ZERO PERIOD IS UNDEFINED IN GLSL: THE RESULT DEPENDS ON THE GPU.)
	const vec3 hash_period = vec3(0.0);
	const vec4 hash_seed = vec4(0.0);

	vec3 containing_cell = hex_round(cube_coord);
	float nearest_distance_sq = 7.0;

	if (position_jitter == 0.0) {
		// REGULAR LATTICE: THE NEAREST CENTRE IS ALWAYS THE CONTAINING CELL OR ONE OF ITS 6 NEIGHBOURS,
		// AND NO RANDOM OFFSET IS NEEDED (IT WOULD BE MULTIPLIED BY ZERO ANYWAY).
		for (int x = -1; x <= 1; ++x) {
			for (int y = -1; y <= 1; ++y) {
				if (-1 <= x + y && x + y <= 1) {
					vec3 center = containing_cell + vec3(x, y, -x - y);
					vec3 to_center = center - cube_coord;
					nearest_distance_sq = min(nearest_distance_sq, dot(to_center, to_center));
				}
			}
		}
	} else {
		// DISPLACED CENTRES CAN COME FROM UP TO 2 CELLS AWAY: 19 CANDIDATES.
		for (int x = -2; x <= 2; ++x) {
			for (int y = -2; y <= 2; ++y) {
				if (-2 <= x + y && x + y <= 2) {
					vec3 cell = containing_cell + vec3(x, y, -x - y);
					vec3 center = cell + position_jitter * random_hex_offset(vec4(floor(mod(cell + 0.5, hash_period)), 0) + hash_seed);
					vec3 to_center = center - cube_coord;
					nearest_distance_sq = min(nearest_distance_sq, dot(to_center, to_center));
				}
			}
		}
	}
	return nearest_distance_sq;
}

// CONVERTS PLANE COORDINATES INTO CUBE COORDINATES.
vec3 xy_to_cube(vec2 plane_coord) {
	return vec3(+2, -1, -1) / 3.0 * plane_coord.x + vec3(0, +1, -1) / sqrt(3.0) * plane_coord.y;
}

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 grid_coord = (image_uv - 0.5) * ruling * format / inch_to_mm;
	grid_coord *= 2.0;
	grid_coord *= rotation_matrix(screen_angle);

	float distance_sq = nearest_hex_center_distance_sq(xy_to_cube(grid_coord), randomness_position);

	// REVERSED EDGES (0.69 > -0.04): UNDEFINED BY THE GLSL SPECIFICATION, KEPT FOR IDENTICAL OUTPUT.
	float screen_threshold = smoothstep(0.69, -0.04, distance_sq);

	fragColor = step(screen_threshold, texture(image, image_uv).r);
}
