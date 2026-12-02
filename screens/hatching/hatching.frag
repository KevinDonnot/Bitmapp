#version 300 es
precision mediump float;

// HATCHING SCREEN: A TILED HATCHING TEXTURE (HATCHING_MASK) IS USED AS THE THRESHOLD PATTERN.
// THE RESULT IS SMOOTHED AND RE-BINARISED BY BLUR.FRAG.

uniform sampler2D image;
uniform sampler2D hatching_mask;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float pattern_cells_divisor = 2.0; // ONE PATTERN TILE COVERS THIS MANY CELLS

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float image_gray = texture(image, image_uv).r;
	image_gray *= 0.82;
	image_gray += 0.099;

	// TILE COORDINATES: ONE UNIT = ONE TILE OF THE HATCHING TEXTURE.
	vec2 tile_coord = (image_uv - 0.5) * ruling * format / inch_to_mm / pattern_cells_divisor;
	tile_coord = tile_coord * rotation_matrix(screen_angle);
	vec2 tile_position = fract(tile_coord) - 0.5; // [-0.5, 0.5]

	float screen_threshold = texture(hatching_mask, tile_position + 0.5).r;

	fragColor = step(screen_threshold, image_gray);
}
