#version 300 es
precision mediump float;

// MACPAINT SCREEN: THE IMAGE IS POSTERISED ON A FEW GRAY LEVELS, AND EACH LEVEL IS DRAWN WITH AN 8 X 8 PIXEL
// PATTERN TAKEN FROM AN ATLAS (MACPAINT TEXTURE, 6 X 6 PATTERNS). "MOTIFS" LISTS THE PATTERNS SELECTED BY THE USER.

uniform sampler2D image;
uniform sampler2D macpaint; // PATTERN ATLAS
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

// SELECTED PATTERN IDS, IN INCREASING GRAY ORDER, FOLLOWED BY -1 UP TO THE END OF THE ARRAY.
const int pattern_slot_count = 36;
uniform int motifs[pattern_slot_count];

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float cell_density_factor = 3.0;     // CELLS PER SCREEN PERIOD
const float pattern_size = 8.0;            // PIXELS PER SIDE OF A PATTERN
const float atlas_columns = 6.0;           // PATTERNS PER ROW OF THE ATLAS

// NUMBER OF SELECTED PATTERNS = INDEX OF THE FIRST -1 OF "MOTIFS".
// THE ARRAY IS PACKED (IDS FIRST, -1 AFTER), SO A BINARY SEARCH REPLACES THE FORMER SCAN OF THE 36 SLOTS:
// 6 READS INSTEAD OF UP TO 36 FOR EVERY FRAGMENT. AN ARRAY WITHOUT ANY -1 GIVES 0, AS BEFORE.
int count_selected_patterns() {
	if (motifs[pattern_slot_count - 1] != -1) {
		return 0;
	}
	int first_candidate = 0;
	int last_candidate = pattern_slot_count - 1; // MOTIFS[LAST_CANDIDATE] IS ALWAYS -1
	for (int search_step = 0; search_step < 6; search_step++) { // 2^6 >= 36
		int middle = (first_candidate + last_candidate) / 2;
		if (motifs[middle] == -1) {
			last_candidate = middle;
		} else {
			first_candidate = middle + 1;
		}
	}
	return last_candidate;
}

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float pattern_count = float(count_selected_patterns());
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	mat2 grid_rotation = rotation_matrix(screen_angle);

	// ROTATED GRID: ONE UNIT = ONE CELL. THE IMAGE IS SAMPLED AT THE CENTRE OF THE CELL.
	vec2 cells_per_image = format / inch_to_mm * ruling * cell_density_factor;
	vec2 grid_coord = transpose(grid_rotation) * (image_uv * cells_per_image);
	vec2 cell_index = floor(grid_coord);
	vec2 cell_center_uv = (grid_rotation * (cell_index + 0.5)) / cells_per_image;

	// POSTERISATION. PURE BLACK AND PURE WHITE ARE TWO EXTRA LEVELS.
	float gray_level_count = pattern_count + 2.0;
	float image_gray = texture(image, cell_center_uv).r;
	image_gray = floor(image_gray * gray_level_count) / gray_level_count;

	float output_value;

	if (image_gray < 1.0 / gray_level_count - 0.01) {
		output_value = 0.0; // PURE BLACK
	} else if (image_gray >= 1.0 - (1.0 / gray_level_count)) {
		output_value = 1.0; // PURE WHITE
	} else {
		// PATTERN TO USE, AND ITS POSITION IN THE ATLAS.
		image_gray -= 1.0 / gray_level_count;
		int level_index = int(floor(image_gray * gray_level_count));
		float pattern_id = float(motifs[level_index]);
		float atlas_column = mod(pattern_id, atlas_columns);
		float atlas_row = floor(pattern_id / atlas_columns);

		// INTEGER PIXEL INSIDE THE PATTERN (0..7), FROM THE SAME CELL AS THE IMAGE SAMPLE,
		// THEN POSITION IN THE ATLAS IN INTEGER PIXELS (THE ATLAS IS FLIPPED IN Y).
		vec2 pixel_in_pattern = mod(cell_index, pattern_size);
		float atlas_x = pixel_in_pattern.x + atlas_column * pattern_size;
		float atlas_y = pixel_in_pattern.y + (atlas_columns - atlas_row - 1.0) * pattern_size;
		output_value = texelFetch(macpaint, ivec2(int(atlas_x), int(atlas_y)), 0).r;
	}

	fragColor = output_value;
}
