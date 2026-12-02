#version 300 es
precision mediump float;

// PERMUTATION SCREEN: EACH CELL SHOWS ONE PATTERN OF AN ATLAS, CHOSEN BY THE DARKNESS OF THE IMAGE
// SAMPLED AT THE CENTRE OF THE CELL. THE ATLAS IS EITHER THE DEFAULT ONE (13 PATTERNS) OR A CUSTOM ONE.

uniform sampler2D image;
uniform sampler2D permutation_default;  // DEFAULT PATTERN ATLAS
uniform sampler2D custom_patterns_map;  // CUSTOM PATTERN ATLAS
uniform float ruling, angle, custom_patterns;
uniform float custom_patterns_map_steps; // NUMBER OF PATTERNS OF THE CUSTOM ATLAS

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float default_pattern_count = 13.0;

// VALUE OF THE PATTERN OF THE ATLAS THAT MATCHES THE INK AMOUNT, AT THE POSITION CELL_POSITION OF THE CELL.
// THE ATLAS IS A SQUARE GRID OF PATTERN_COUNT PATTERNS.
float get_atlas_value(sampler2D atlas, float ink_amount, vec2 cell_position, float pattern_count) {
	float atlas_side = ceil(sqrt(pattern_count)); // PATTERNS PER ROW AND PER COLUMN

	// POSITION IN THE ATLAS.
	float pattern_id = floor(ink_amount * pattern_count * 0.99);
	cell_position = fract(cell_position) + vec2(mod(pattern_id, atlas_side), floor(pattern_id / atlas_side));
	cell_position /= atlas_side;

	float pattern_value = texture(atlas, cell_position).r;
	pattern_value *= 2.0;
	return pattern_value;
}

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -angle;

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	mat2 grid_rotation = rotation_matrix(screen_angle);

	// GRID COORDINATES: ONE UNIT = ONE CELL.
	vec2 grid_coord = (image_uv - 0.5) * ruling * format / inch_to_mm * grid_rotation;

	// THE IMAGE IS SAMPLED AT THE CENTRE OF THE CELL (BACK TO IMAGE UV WITH THE INVERSE ROTATION).
	vec2 cell_center = ceil(grid_coord) - 0.5;
	cell_center = cell_center * transpose(grid_rotation) / ruling / format * inch_to_mm + 0.5;
	float ink_amount = 1.0 - texture(image, cell_center).r;
	float source_gray = 1.0 - ink_amount;

	// VALUE OF THE PATTERN AT THIS PIXEL.
	float pattern_value = 0.0;
	if (custom_patterns < 1.0) {
		pattern_value = get_atlas_value(permutation_default, ink_amount, grid_coord, default_pattern_count);
	} else if (custom_patterns < 2.0) {
		pattern_value = get_atlas_value(custom_patterns_map, ink_amount, grid_coord, custom_patterns_map_steps);
	}
	float output_value = 1.0 - step(pattern_value, 0.5);

	// RETURN TO PURE BLACK AND WHITE.
	if (source_gray <= 0.005) {
		output_value = 0.0;
	} else if (source_gray >= 0.995) {
		output_value = 1.0;
	}

	fragColor = output_value;
}
