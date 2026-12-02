#version 300 es
precision mediump float;

// AMPLITUDE-MODULATED SCREEN: ONE ROUND DOT PER CELL, ON A SQUARE GRID.
// THE DOT GROWS WITH THE DARKNESS OF THE IMAGE (THRESHOLD = 1 - DISTANCE TO THE CELL CENTRE).

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_id;
uniform int color_count;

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

	// GRID COORDINATES: ONE UNIT = ONE CELL. EACH COLOR CHANNEL IS SHIFTED TO DECORRELATE THE SCREENS.
	vec2 grid_coord = image_uv * format / inch_to_mm * ruling;
	grid_coord *= rotation_matrix(screen_angle);
	grid_coord += float(color_id) * 100.0;

	// DISTANCE TO THE CENTRE OF THE CURRENT CELL. (THE FORMER WORLEY "CELLULAR" SEARCH WITH JITTER = 0
	// ALWAYS RETURNED THIS VALUE: THE NEAREST FEATURE POINT IS THE CENTRE OF THE CELL ITSELF.)
	// DERIVED FROM THE CELLULAR NOISE ("WORLEY NOISE") BY STEFAN GUSTAVSON, COPYRIGHT (C) 2011-04-19, MIT LICENSE:
	// https://github.com/stegu/webgl-noise
	float distance_to_cell_center = length(fract(grid_coord) - 0.5);

	float image_gray = texture(image, image_uv).r;
	float screen_threshold = 1.0 - distance_to_cell_center;
	screen_threshold *= 1.45;
	screen_threshold -= 0.45;

	float output_value = step(screen_threshold, image_gray);

	// PURE WHITE AND PURE BLACK ARE FORCED (NO DOT / FULL DOT).
	if (image_gray >= 0.995) {
		output_value = 1.0;
	} else if (image_gray <= 0.005) {
		output_value = 0.0;
	}

	fragColor = output_value;
}
