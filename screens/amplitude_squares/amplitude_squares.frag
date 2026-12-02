#version 300 es
precision mediump float;

// AMPLITUDE-MODULATED SCREEN: ONE SQUARE DOT PER CELL, ON A ROTATED SQUARE GRID.
// "DEFORM" OFF: THE IMAGE IS SAMPLED AT THE CENTRE OF EACH CELL (CLEAN SQUARES).
// "DEFORM" ON : THE IMAGE IS SAMPLED UNDER EVERY PIXEL (THE SQUARES FOLLOW THE IMAGE CONTOURS).

uniform sampler2D image;
uniform float ruling, randomness_position, deform;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out vec4 fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = vec4(vec3(outside_zone_value), 1.0);
		return;
	}

	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	mat2 grid_rotation = rotation_matrix(screen_angle);

	// GRID COORDINATES: ONE UNIT = ONE CELL.
	vec2 grid_coord = (image_uv - 0.5) * ruling * format / inch_to_mm;
	grid_coord *= grid_rotation;
	vec2 cell_index = ceil(grid_coord);

	// POSITION WHERE THE IMAGE IS SAMPLED, IN GRID COORDINATES (BACK TO IMAGE UV WITH THE INVERSE ROTATION).
	vec2 sample_coord = grid_coord;
	if (deform > 0.5) {
		sample_coord = cell_index - 0.5;
	}
	vec2 sample_uv = sample_coord * transpose(grid_rotation) * inch_to_mm / ruling / format + 0.5;

	float half_square_size = (1.0 - texture(image, sample_uv).r) * 0.5;

	// POSITION INSIDE THE CELL, [-0.5, 0.5]. EACH SQUARE IS RANDOMLY SHIFTED, LESS WHEN IT IS BIG.
	vec2 cell_position = fract(grid_coord) - 0.5;
	cell_position += (hash_2d_to_2d(cell_index) - 0.5) * (0.5 - half_square_size) * randomness_position * 2.0;

	float distance_to_center = max(abs(cell_position.x), abs(cell_position.y)); // SQUARE DISTANCE
	fragColor = vec4(vec3(step(half_square_size, distance_to_center)), 1.0);
}
