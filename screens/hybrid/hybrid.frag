#version 300 es
precision highp float;

// HYBRID SCREEN: A EUCLIDEAN SCREEN IN THE MID-TONES, AND ROUND DOTS THAT GROW FROM THE HIGHLIGHTS
// (AND FROM THE SHADOWS, INVERTED) WITH AN OPTIONAL BAYER MODULATION AND DOT SHIFT.
//
//   RAW_LEVEL > HYBRID_START      -> DOTS ON A LIGHT BACKGROUND  (BLURRED_DOT_SCREEN)
//   RAW_LEVEL < 1 - HYBRID_START  -> INVERTED DOTS ON A DARK BACKGROUND
//   OTHERWISE                     -> EUCLIDEAN SCREEN (TWO COSINE WAVES)

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;
uniform int use_bayer;            // 1 = BAYER MODULATION OF THE DOT SIZE IN THE HYBRID ZONES
uniform int use_dot_shift;        // 1 = MOVE EACH DOT INSIDE ITS CELL
uniform float hybrid_start_level; // HYBRID_START CONVERTED TO A (REMAPPED) LEVEL

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

// ---------------------------------------------------------------------------
// TUNING CONSTANTS
// ---------------------------------------------------------------------------
const float pi = 3.14159265;
const float sqrt_half = 0.70710678;                 // 1 / SQRT(2): HALF DIAGONAL OF A UNIT CELL, USED TO NORMALISE RADII
const float dot_blur = 1.0;                         // BLUR OF THE DOT, FIXED AT 1.0
const float dot_blur_half_width = dot_blur * 0.5;   // HALF WIDTH OF THE DOT EDGE TRANSITION
const float min_dot_diameter = 0.0;                 // SMALLEST DOT KEPT IN THE HYBRID ZONES (FRACTION OF THE CELL SIDE)
const float bayer_rank_softness = 1.0;              // 1 = CONTINUOUS BAYER RANK (GRADUATED SIZES), 0 = TWO SIZES ONLY
const float euclidean_amplitude = 0.275;            // AMPLITUDE OF EACH COSINE OF THE EUCLIDEAN SCREEN
const float hybrid_start = 0.67;
const float bayer_gain = 2.5;
const float shift_start = 0.72;
const float shift_end = 0.80;
const float remap_scale = 0.82;
const float remap_offset = 0.09;                    // (1 - REMAP_SCALE) / 2

const int shift_x_by_row[10]    = int[10](1, 2, 6, 9, 7, 4, 3, 8, 10, 5);  // INDEXED BY THE CELL ROW, DRIVES X
const int shift_y_by_column[10] = int[10](1, 5, 2, 7, 10, 6, 8, 9, 4, 3);  // INDEXED BY THE CELL COLUMN, DRIVES Y

// ---------------------------------------------------------------------------
// DOT MODEL
// ---------------------------------------------------------------------------

// 0 BELOW FROM_VALUE, 1 ABOVE TO_VALUE, LINEAR IN BETWEEN (A STEP WHEN THE RANGE IS EMPTY).
float linear_ramp(float from_value, float to_value, float x) {
	return to_value <= from_value + 1e-4 ? step(from_value, x)
	                                      : clamp((x - from_value) / (to_value - from_value), 0.0, 1.0);
}

// RADIUS (IN CELL UNITS, BEFORE CLAMPING) OF THE BLURRED DOT THAT GIVES THE REQUESTED GRAY LEVEL.
// CONTAINS AN ASIN AND A SIN: AVOID CALLING IT TWICE WITH THE SAME LEVEL.
float raw_dot_radius(float level) {
	float inverse_smoothstep = 0.5 - sin(asin(clamp(1.0 - 2.0 * level, -1.0, 1.0)) / 3.0);
	return 1.0 - level * (1.0 + 2.0 * dot_blur_half_width) + 2.0 * dot_blur_half_width * inverse_smoothstep;
}

// SQUEEZES THE LEVELS ABOVE HYBRID_START_LEVEL SO THAT WHITE IS REACHED AT THE END OF THE RANGE.
float compress_level(float level) {
	if (level <= hybrid_start_level) return level;
	const float white_level = remap_scale + remap_offset;
	return 0. + (level - hybrid_start_level) * white_level
	                     / max(white_level - hybrid_start_level, 1e-4);
}

// DOT RADIUS ONCE THE BAYER RANK HAS MODULATED ITS AREA. RAW_RADIUS = RAW_DOT_RADIUS() OF THE LEVEL.
float hybrid_dot_radius(float raw_radius, float source_gray, float bayer_amount, float dither_rank) {
	float base_radius = min(sqrt_half * clamp(raw_radius, 0.0, 1.0), 0.5);
	float base_coverage = pi * base_radius * base_radius;

	// SMALLEST DOT KEPT (DISABLED WHILE MIN_DOT_DIAMETER IS 0: THE BRANCH IS REMOVED AT COMPILE TIME).
	float min_coverage = 0.0;
	if (min_dot_diameter > 0.0) {
		float min_dot_fade = 1.0 - smoothstep(0.99, 1.0, source_gray);
		float min_radius = 0.5 * min_dot_diameter * min_dot_fade;
		min_coverage = pi * min_radius * min_radius;
	}

	// AREA OF THE DOT, MODULATED BY THE BAYER RANK (RANK > 0.5 GROWS THE DOT, RANK < 0.5 SHRINKS IT).
	float cell_coverage = min_coverage + max(base_coverage - min_coverage, 0.0)
	                    * max(1.0 + bayer_gain * bayer_amount * (2.0 * dither_rank - 1.0), 0.0);
	return sqrt(cell_coverage / pi) / sqrt_half;
}

// BINARY SCREEN MADE OF BLURRED DOTS.
//   GRID_POS   : POSITION IN THE ROTATED GRID (ONE UNIT = ONE CELL)
//   CELL_GRAY  : IMAGE GRAY LEVEL SAMPLED AT THE CENTRE OF THE CELL
//   PIXEL_LEVEL: REMAPPED GRAY LEVEL UNDER THE PIXEL
float blurred_dot_screen(vec2 grid_pos, float cell_gray, float pixel_level) {
	vec2 cell_pos = fract(grid_pos) - 0.5;   // POSITION INSIDE THE CELL, [-0.5, 0.5]
	float level = pixel_level;
	float mask_offset = 0.0;                 // CONSTANT ADDED TO THE BLURRED DOT MASK (CHANGES THE DOT SIZE)
	vec2 dot_shift = vec2(0.0);              // DISPLACEMENT OF THE DOT CENTRE INSIDE THE CELL

	if (use_bayer == 1 || use_dot_shift == 1) {
		vec2 cell_index = floor(grid_pos);   // INTEGER INDEX OF THE CELL
		float bayer_amount = linear_ramp(hybrid_start, 1.0, cell_gray);

		if (bayer_amount > 0.0 || use_dot_shift == 1) {
			// RANK OF THE CELL IN THE 16 X 16 BAYER MATRIX, IN ]0, 1[. (THE MATRIX IS INDEXED [ROW][COLUMN].)
			ivec2 bayer_cell = ivec2(mod(cell_index, 16.0));
			float bayer_value = (float(bayer_rank(bayer_cell.yx, 4)) + 0.5) / 256.0;
			float dither_rank = mix(step(0.5, bayer_value), bayer_value, bayer_rank_softness);

			bool bayer_modulates_dot = use_bayer == 1 && bayer_amount > 0.0;

			if (bayer_modulates_dot) {
				float pixel_raw_radius = raw_dot_radius(level);
				mask_offset = hybrid_dot_radius(pixel_raw_radius, cell_gray, bayer_amount, dither_rank) - pixel_raw_radius;
			}

			if (use_dot_shift == 1) {
				float cell_level = compress_level(cell_gray * remap_scale + remap_offset);
				float cell_raw_radius = raw_dot_radius(cell_level);
				float cell_dot_radius = bayer_modulates_dot
				                      ? hybrid_dot_radius(cell_raw_radius, cell_gray, bayer_amount, dither_rank)
				                      : clamp(cell_raw_radius, 0.0, 1.0);
				float cell_radius = min(sqrt_half * max(cell_dot_radius, 0.0), 0.5);

				vec2 block_10 = floor(mod(grid_pos, 10.0));   // CELL POSITION IN A 10 X 10 BLOCK
				float shift_x_value = float(shift_x_by_row[(1 + int(block_10.y)) % 10]);
				float shift_y_value = float(shift_y_by_column[(1 + int(block_10.x)) % 10]);
				float shift_x_dir = (shift_x_value - 5.5) / 4.5;   // 1 -> -1 (LEFT),  10 -> +1 (RIGHT)
				float shift_y_dir = (shift_y_value - 5.5) / 4.5;   // 1 -> -1 (TOP),   10 -> +1 (BOTTOM)

				// THE DOT CAN ONLY MOVE BY THE ROOM LEFT BETWEEN ITS EDGE AND THE CELL BORDER.
				float shift_amount = linear_ramp(shift_start, shift_end, cell_gray);
				dot_shift = vec2(shift_x_dir, -shift_y_dir) * max(0.5 - cell_radius, 0.0) * shift_amount;
			}
		}
	}

	float distance_to_dot = length(cell_pos - dot_shift) / sqrt_half;
	float dot_mask = 1.0 - distance_to_dot + mask_offset;

	float blur_half_width = max(dot_blur_half_width, 1e-4);
	float blurred_level = mix(-blur_half_width, 1.0 + blur_half_width, level);
	float screen_gray = smoothstep(dot_mask - blur_half_width, dot_mask + blur_half_width, blurred_level);
	return step(level, screen_gray);
}

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	mat2 grid_rotation = rotation_matrix(screen_angle);
	mat2 inverse_grid_rotation = transpose(grid_rotation);

	float pixel_gray = texture(image, image_uv).r;
	float raw_level = pixel_gray * remap_scale + remap_offset;   // UNCOMPRESSED LEVEL (EUCLIDEAN SCREEN)

	vec2 grid_scale = ruling * format / inch_to_mm;              // NUMBER OF CELLS ALONG EACH AXIS
	vec2 grid_pos = (image_uv - 0.5) * grid_scale * grid_rotation;

	float output_value;

	if (raw_level > hybrid_start) {
		// LIGHT ZONE: DOTS ON A WHITE BACKGROUND.
		float light_cell_gray = texture(image, ((floor(grid_pos) + 0.5) * inverse_grid_rotation) / grid_scale + 0.5).r;
		output_value = blurred_dot_screen(grid_pos, light_cell_gray, compress_level(raw_level));
	} else if (raw_level < hybrid_start && raw_level < 1.0 - hybrid_start) {
		// DARK ZONE: THE SAME SCREEN ON THE INVERTED IMAGE, INVERTED BACK. THE GRID IS SHIFTED BY HALF A CELL.
		float dark_cell_gray = texture(image, (floor(grid_pos + 0.5) * inverse_grid_rotation) / grid_scale + 0.5).r;
		float dark_pixel_level = compress_level((1.0 - pixel_gray) * remap_scale + remap_offset);
		output_value = 1.0 - blurred_dot_screen(grid_pos + 0.5, 1.0 - dark_cell_gray, dark_pixel_level);
	} else {
		// MID-TONES: EUCLIDEAN SCREEN.
		vec2 cell_pos = fract(grid_pos) - 0.5;                      // POSITION INSIDE THE CELL, [-0.5, 0.5]
		float cosine_x = euclidean_amplitude * cos(6.28318531 * cell_pos.x);
		float cosine_y = euclidean_amplitude * cos(6.28318531 * cell_pos.y);
		float euclidean_mask = 0.5 + cosine_x + cosine_y;           // CENTRED ON 0.5 TO COMPARE WITH THE LEVEL
		output_value = step(euclidean_mask, raw_level);             // WHITE WHEN THE LEVEL EXCEEDS THE MASK
	}

	fragColor = output_value;
}
