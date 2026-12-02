#version 300 es
precision highp float;

// BAYER ORDERED DITHERING, COMPUTED ON A ROTATED GRID.
// "MATRICE" IS THE ORDER OF THE BAYER MATRIX: 0 = CHECKERBOARD, 1 = 2X2, ... 5 = 32X32.
// THE IMAGE IS SAMPLED ONCE PER CELL (AT ITS CENTRE).

uniform sampler2D image;
uniform float ruling, matrix;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float cell_density_factor = 3.0; // CELLS PER SCREEN PERIOD

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	mat2 grid_rotation = rotation_matrix(screen_angle);

	// GRID OF CELLS: CELLS_PER_IMAGE.X CELLS ACROSS THE IMAGE WIDTH, CELLS_PER_IMAGE.Y ACROSS ITS HEIGHT.
	vec2 cells_per_image = format / inch_to_mm * ruling * cell_density_factor;
	vec2 grid_coord = image_uv * cells_per_image;
	grid_coord = grid_coord * grid_rotation;
	vec2 cell_index = floor(grid_coord);

	// IMAGE SAMPLE TAKEN AT THE CENTRE OF THE CELL (BACK TO IMAGE UV WITH THE INVERSE ROTATION).
	vec2 cell_center = cell_index + 0.5;
	vec2 cell_center_uv = grid_rotation * cell_center / cells_per_image;
	float image_gray = texture(image, cell_center_uv).r;

	int matrix_order = int(matrix);
	float bayer_threshold = float(bayer_rank(ivec2(cell_index), matrix_order)) / float(1 << (2 * matrix_order));

	fragColor = step(bayer_threshold, image_gray);
}
