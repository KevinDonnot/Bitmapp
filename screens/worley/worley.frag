#version 300 es
precision mediump float;

// WORLEY (CELLULAR) NOISE SCREEN: THE THRESHOLD IS 1 MINUS THE DISTANCE TO THE NEAREST RANDOM FEATURE POINT.

uniform sampler2D image;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_frequency_scale = 2.;

// DISTANCE TO THE NEAREST FEATURE POINT (F1 OF THE WORLEY NOISE), SEARCHED IN THE 3 X 3 CELLS AROUND THE POINT.
// FEATURE POINT POSITIONS COME ONLY FROM HASH_2D_TO_1D: THE PATTERN IS DETERMINISTIC.
// (THE ORIGINAL ALSO TRACKED THE SECOND NEAREST DISTANCE F2, WHICH THIS SCREEN NEVER USED.)
float nearest_feature_distance(vec2 position) {
	vec2 cell = floor(position);
	vec2 position_in_cell = fract(position);

	float nearest_distance_squared = 1.0e6;

	for (int row = -1; row <= 1; ++row) {
		for (int column = -1; column <= 1; ++column) {
			vec2 cell_offset = vec2(float(column), float(row));
			vec2 neighbor_cell = cell + cell_offset;

			// TWO HASHES OF THE SAME CELL GIVE THE X AND Y COORDINATES OF ITS FEATURE POINT.
			float hash_x = hash_2d_to_1d(neighbor_cell);
			float random_x = 0.9 * hash_x;
			float random_y = 0.9 * hash_2d_to_1d(neighbor_cell - hash_x);
			vec2 feature_point = cell_offset + vec2(random_x, random_y);

			vec2 to_feature_point = position_in_cell - feature_point;
			nearest_distance_squared = min(nearest_distance_squared, dot(to_feature_point, to_feature_point));
		}
	}

	return sqrt(nearest_distance_squared);
}

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 noise_coord = image_uv * format / inch_to_mm * ruling * noise_frequency_scale;
	noise_coord += color_id * 100.0;

	float image_gray = texture(image, image_uv).r;
	float screen_threshold = 1.025;
	screen_threshold -= nearest_feature_distance(noise_coord);

	// ADJUST CONTRASTS (TWO SEPARATE GAIN CALLS: EACH KEEPS A CONSTANT EXPONENT).
	if (screen_threshold > 0.5) {
		screen_threshold = gain_curve(screen_threshold, 1.3);
	} else {
		screen_threshold = gain_curve(screen_threshold, 4.);
	}

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE.
	if (image_gray >= 0.995) {
		output_value = 1.0;
	} else if (image_gray <= 0.005) {
		output_value = 0.0;
	}

	fragColor = output_value;
}
