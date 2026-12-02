#version 300 es
precision highp float;

// WHITE-NOISE SCREEN: ONE RANDOM THRESHOLD PER CELL. THE IMAGE IS BLURRED OVER THE CELL (3 X 3 TENT FILTER)
// BEFORE BEING COMPARED WITH THE THRESHOLD OF THE CELL.

uniform sampler2D image;
uniform float ruling;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float cells_per_ruling_unit = 3.0;

// 3 X 3 TENT FILTER [1 2 1; 2 4 2; 1 2 1] / 16 AROUND A POINT, WITH A STEP OF HALF A CELL.
float blurred_gray(vec2 center_uv, vec2 cells_per_image) {
	vec2 half_cell = .5 / cells_per_image;
	vec2 step_x = vec2(half_cell.x, 0.0);
	vec2 step_y = vec2(0.0, half_cell.y);

	float center = textureLod(image, center_uv, 0.0).r;
	float left = textureLod(image, center_uv - step_x, 0.0).r;
	float right = textureLod(image, center_uv + step_x, 0.0).r;
	float up = textureLod(image, center_uv - step_y, 0.0).r;
	float down = textureLod(image, center_uv + step_y, 0.0).r;
	float up_left = textureLod(image, center_uv - step_x - step_y, 0.0).r;
	float up_right = textureLod(image, center_uv + step_x - step_y, 0.0).r;
	float down_left = textureLod(image, center_uv - step_x + step_y, 0.0).r;
	float down_right = textureLod(image, center_uv + step_x + step_y, 0.0).r;

	return (
		4.0 * center +
		2.0 * (left + right + up + down) +
		up_left + up_right + down_left + down_right
	) / 16.0;
}

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 cells_per_image = format / inch_to_mm * ruling * cells_per_ruling_unit;
	vec2 cell_index = floor(image_uv * cells_per_image);
	vec2 cell_center_uv = (cell_index + 0.5) / cells_per_image;

	float image_gray = blurred_gray(cell_center_uv, cells_per_image);
	float screen_threshold = hash_2d_to_1d(cell_index);

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE.
	if (image_gray <= 0.005) {
		output_value = 0.;
	}
	if (image_gray >= 0.99) {
		output_value = 1.;
	}

	fragColor = output_value;
}
