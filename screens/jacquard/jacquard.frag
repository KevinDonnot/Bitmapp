#version 300 es
precision mediump float;

// JACQUARD SCREEN: THE IMAGE IS POSTERISED ON A FEW GRAY LEVELS, AND EACH LEVEL IS DRAWN WITH
// A SMALL PATTERN TAKEN FROM AN ATLAS (JACQUARD TEXTURE, 4 X 4 PATTERNS OF 16 X 16 PIXELS).

uniform sampler2D image;
uniform sampler2D jacquard; // PATTERN ATLAS
uniform float ruling;
uniform int color_count, color_id;
uniform int orientation; // 1 = PATTERNS ROTATED BY A QUARTER TURN

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float cell_density_factor = 3.0;     // CELLS PER SCREEN PERIOD
const float pattern_count = 15.0;          // PATTERNS USED BETWEEN PURE BLACK AND PURE WHITE
const float pattern_size = 16.0;           // PIXELS PER SIDE OF A PATTERN
const float atlas_columns = 4.0;           // PATTERNS PER ROW OF THE ATLAS
const float quarter_turn = 1.5707963268;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	// THE IMAGE IS SAMPLED ONCE PER CELL, THEN POSTERISED. PURE BLACK AND PURE WHITE ARE TWO EXTRA LEVELS.
	vec2 cells_per_image = format / inch_to_mm * ruling * cell_density_factor;
	vec2 cell_uv = floor(image_uv * cells_per_image) / cells_per_image;
	float gray_level_count = pattern_count + 2.0;
	float image_gray = texture(image, cell_uv).r;
	image_gray = floor(image_gray * gray_level_count) / gray_level_count;

	// ROTATES THE PLACEMENT OF THE PATTERNS.
	if (orientation == 1) {
		image_uv *= rotation_matrix(quarter_turn);
		cells_per_image *= rotation_matrix(quarter_turn);
	}

	float output_value;

	if (image_gray < 1.0 / gray_level_count - 0.01) {
		output_value = 0.0; // PURE BLACK
	} else if (image_gray >= 1.0 - (1.0 / gray_level_count)) {
		output_value = 1.0; // PURE WHITE
	} else {
		// PATTERN TO USE, AND ITS POSITION IN THE ATLAS.
		image_gray -= 1.0 / gray_level_count;
		float pattern_index = floor(image_gray * gray_level_count);
		float atlas_column = mod(pattern_index, atlas_columns);
		float atlas_row = floor(pattern_index / atlas_columns);

		// PIXEL INSIDE THE PATTERN, THEN POSITION IN THE ATLAS (THE ATLAS IS FLIPPED IN Y).
		float pixel_y = floor(image_uv.y * cells_per_image.y);
		pixel_y = mod(pixel_y, pattern_size);
		pixel_y += (atlas_columns - atlas_row - 1.0) * pattern_size;
		float pixel_x = mod(image_uv.x * cells_per_image.x, pattern_size);
		pixel_x += atlas_column * pattern_size;

		vec2 atlas_uv = vec2(pixel_x, pixel_y) / (atlas_columns * pattern_size);
		output_value = texture(jacquard, atlas_uv).r;
	}

	fragColor = output_value;
}
