#version 300 es
precision mediump float;

// AMPLITUDE-MODULATED LINE SCREEN: THE LINE WIDTH FOLLOWS THE DARKNESS OF THE IMAGE.
// THE IMAGE IS SAMPLED ONCE PER GRID CELL (AT ITS CENTRE), SO EVERY LINE HAS A CONSTANT WIDTH.

uniform sampler2D image;
uniform float ruling, randomness_position;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	mat2 grid_rotation = rotation_matrix(screen_angle);

	// GRID COORDINATES: ONE UNIT = ONE CELL.
	vec2 grid_coord = (image_uv - 0.5) * ruling * format / inch_to_mm;
	grid_coord *= grid_rotation;
	vec2 cell_index = ceil(grid_coord);

	// IMAGE SAMPLE TAKEN AT THE CENTRE OF THE CELL (BACK TO IMAGE UV WITH THE INVERSE ROTATION).
	vec2 cell_center_uv = (cell_index - 0.5) * transpose(grid_rotation) * inch_to_mm / ruling / format + 0.5;
	float half_line_width = (1.0 - texture(image, cell_center_uv).r) / 2.0;

	// SLIGHT STRETCH SO THAT PURE WHITE AND PURE BLACK GIVE NO LINE / A FULL LINE.
	half_line_width *= 1.01;
	half_line_width -= 0.005;

	// ONLY THE POSITION ACROSS THE LINE MATTERS (Y). EACH LINE IS RANDOMLY SHIFTED, LESS WHEN IT IS THICK.
	float position_across_line = fract(grid_coord.y) - 0.5;
	position_across_line += (hash_2d_to_2d(cell_index).y - 0.5) * (0.5 - half_line_width) * randomness_position * 2.0;

	fragColor = step(half_line_width, abs(position_across_line));
}
