#version 300 es
precision mediump float;

// AMPLITUDE-MODULATED SCREEN: ROUND DOTS ON A STAGGERED (BRICK-LIKE) GRID.
// THE RADIUS OF THE DOT FOLLOWS THE DARKNESS OF THE IMAGE.

uniform sampler2D image;
uniform float ruling;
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

	float dot_radius = (1.0 - texture(image, image_uv).r) * 0.705;

	// GRID COORDINATES: ONE UNIT = ONE CELL. EVERY OTHER ROW IS SHIFTED BY HALF A CELL.
	vec2 grid_coord = (image_uv - 0.5) * ruling * format / inch_to_mm * rotation_matrix(screen_angle);
	float is_odd_row = floor(mod(grid_coord.y, 2.0));
	grid_coord.x += is_odd_row / 2.0;

	vec2 cell_position = fract(grid_coord - 0.5) - 0.5; // POSITION INSIDE THE CELL, [-0.5, 0.5]

	fragColor = step(dot_radius, length(cell_position));
}
