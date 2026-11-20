#version 300 es
precision highp float;

uniform sampler2D image;
uniform vec2 resolution;

in vec2 uv;
out float fragColor;

uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

// ---- user settings ----
uniform int   use_bayer;             // 1 = Bayer modulation of the dot size in the hybrid zones
uniform int   use_dot_shift;         // 1 = move each dot inside its cell

uniform float hybrid_start_level;    // hybrid_start converted to a (remapped) level

///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
///////////////////////
/* {{ HELPER FUNCTIONS }} */


float hash(float v) { return fract(sin(v)*43758.5); }




// ---- constants ----
const float PI = 3.14159265;
const float SQRT_HALF = 0.70710678;                // 1 / sqrt(2): half diagonal of a unit cell, used to normalise radii
const float DOT_BLUR = 1.0;                        // blur of the dot, fixed at 1.0
const float DOT_BLUR_HALF_WIDTH = DOT_BLUR * 0.5;  // half width of the dot edge transition
const float MIN_DOT_DIAMETER = 0.0;                // smallest dot kept in the hybrid zones (fraction of the cell side)
const float BAYER_RANK_SOFTNESS = 1.0;             // 1 = continuous Bayer rank (graduated sizes), 0 = two sizes only
const float EUCLIDEAN_AMPLITUDE = 0.275;           // amplitude of each cosine of the Euclidean screen

const float HYBRID_START = 0.67;
const float BAYER_GAIN = 2.5;
const float SHIFT_START =  0.72;
const float SHIFT_END = 0.80;

// Gray -> level remap, SYMMETRIC: remap(1 - g) = 1 - remap(g), so that the light and dark
// zones behave as exact mirrors (margin of 0.09 at both ends).
const float REMAP_SCALE = 0.82;
const float REMAP_OFFSET = 0.09;                   // (1 - REMAP_SCALE) / 2

// 16x16 Bayer matrix (values 0..255), row by row
const float BAYER_16X16[256] = float[256](
	  0., 128.,  32., 160.,   8., 136.,  40., 168.,   2., 130.,  34., 162.,  10., 138.,  42., 170.,
	192.,  64., 224.,  96., 200.,  72., 232., 104., 194.,  66., 226.,  98., 202.,  74., 234., 106.,
	 48., 176.,  16., 144.,  56., 184.,  24., 152.,  50., 178.,  18., 146.,  58., 186.,  26., 154.,
	240., 112., 208.,  80., 248., 120., 216.,  88., 242., 114., 210.,  82., 250., 122., 218.,  90.,
	 12., 140.,  44., 172.,   4., 132.,  36., 164.,  14., 142.,  46., 174.,   6., 134.,  38., 166.,
	204.,  76., 236., 108., 196.,  68., 228., 100., 206.,  78., 238., 110., 198.,  70., 230., 102.,
	 60., 188.,  28., 156.,  52., 180.,  20., 148.,  62., 190.,  30., 158.,  54., 182.,  22., 150.,
	252., 124., 220.,  92., 244., 116., 212.,  84., 254., 126., 222.,  94., 246., 118., 214.,  86.,
	  3., 131.,  35., 163.,  11., 139.,  43., 171.,   1., 129.,  33., 161.,   9., 137.,  41., 169.,
	195.,  67., 227.,  99., 203.,  75., 235., 107., 193.,  65., 225.,  97., 201.,  73., 233., 105.,
	 51., 179.,  19., 147.,  59., 187.,  27., 155.,  49., 177.,  17., 145.,  57., 185.,  25., 153.,
	243., 115., 211.,  83., 251., 123., 219.,  91., 241., 113., 209.,  81., 249., 121., 217.,  89.,
	 15., 143.,  47., 175.,   7., 135.,  39., 167.,  13., 141.,  45., 173.,   5., 133.,  37., 165.,
	207.,  79., 239., 111., 199.,  71., 231., 103., 205.,  77., 237., 109., 197.,  69., 229., 101.,
	 63., 191.,  31., 159.,  55., 183.,  23., 151.,  61., 189.,  29., 157.,  53., 181.,  21., 149.,
	255., 127., 223.,  95., 247., 119., 215.,  87., 253., 125., 221.,  93., 245., 117., 213.,  85.
);

// Preset positions of the dot inside its cell (10 values, repeated every 10 cells).
// Value 1 = against the left (x) / top (y) edge, value 10 = against the right (x) / bottom (y) edge.
const int SHIFT_X_BY_ROW[10]    = int[10](1, 2, 6, 9, 7, 4, 3, 8, 10, 5);   // indexed by the cell row, drives x
const int SHIFT_Y_BY_COLUMN[10] = int[10](1, 5, 2, 7, 10, 6, 8, 9, 4, 3);   // indexed by the cell column, drives y



// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Linear ramp: 0 at from_value, 1 at to_value (hard step when to_value <= from_value).
float linear_ramp(float from_value, float to_value, float x) {
	return to_value <= from_value + 1e-4 ? step(from_value, x)
	                                      : clamp((x - from_value) / (to_value - from_value), 0.0, 1.0);
}

// Normalised radius of a blurred dot once thresholded (0 at the cell centre, 1 in the corners).
// A blurred dot thresholded with the image level is exactly a disc d < radius(level), and adding
// a constant c to the dot mask gives a disc d < radius + c. May be slightly negative (no dot).
float raw_dot_radius(float level) {
	float inverse_smoothstep = 0.5 - sin(asin(clamp(1.0 - 2.0 * level, -1.0, 1.0)) / 3.0);
	return 1.0 - level * (1.0 + 2.0 * DOT_BLUR_HALF_WIDTH) + 2.0 * DOT_BLUR_HALF_WIDTH * inverse_smoothstep;
}



// Junction with the Euclidean screen: the hybrid zone (levels from hybrid_start_level up to the
// level of white, 0.91) is linearly compressed into [match_level, 0.91], so that the dot area is
// identical on both sides of the border. Identity when match_level = hybrid_start_level.
float compress_level(float level) {
	if (level <= hybrid_start_level) return level;
	const float white_level = REMAP_SCALE + REMAP_OFFSET;
	return 0. + (level - hybrid_start_level) * white_level
	                     / max(white_level - hybrid_start_level, 1e-4);
}
// Normalised dot radius (0 centre, 1 corners) of a cell in the hybrid zone.
//   level       : remapped level used for the dot size
//   source_gray : source gray at the cell centre (0..1)
//   bayer_amount: strength of the Bayer modulation (0..1)
//   bayer_rank  : rank of the Bayer cell (0..1)
float hybrid_dot_radius(float level, float source_gray, float bayer_amount, float bayer_rank) {
	// base dot: ink coverage of a disc (radius in cell sides)
	float base_radius = min(SQRT_HALF * clamp(raw_dot_radius(level), 0.0, 1.0), 0.5);
	float base_coverage = PI * base_radius * base_radius;

	// smallest dot kept while the cell is not pure white: kept up to a gray of ~0.99, then fades out
	float min_dot_fade = 1.0 - smoothstep(0.99, 1.0, source_gray);
	float min_radius = 0.5 * MIN_DOT_DIAMETER * min_dot_fade;
	float min_coverage = PI * min_radius * min_radius;

	// cell coverage: min_coverage + excess * (1 + gain * amount * (2 * rank - 1)), floored at 0
	float cell_coverage = min_coverage + max(base_coverage - min_coverage, 0.0)
	                    * max(1.0 + BAYER_GAIN * bayer_amount * (2.0 * bayer_rank - 1.0), 0.0);


	return sqrt(cell_coverage / PI) / SQRT_HALF;
}



// ---------------------------------------------------------------------------
// Blurred dot screen (+ Bayer modulation + dot shift) on a given grid.
//   grid_pos    : grid coordinates (1 cell = 1 unit)
//   cell_gray   : source gray at the cell centre (0..1; the dots vanish towards 1)
//   pixel_level : (remapped, compressed) level of the pixel, used to threshold the dot
//   match_level : level of the junction with the Euclidean screen (see compress_level)
// Returns 1 = background, 0 = ink (dot).
// ---------------------------------------------------------------------------
float blurred_dot_screen(vec2 grid_pos, float cell_gray, float pixel_level) {
	vec2 cell_pos = fract(grid_pos) - 0.5;   // position inside the cell, [-0.5, 0.5]
	float level = pixel_level;
	float mask_offset = 0.0;                 // constant added to the blurred dot mask (changes the dot size)
	vec2  dot_shift = vec2(0.0);             // displacement of the dot centre inside the cell

	if (use_bayer == 1 || use_dot_shift == 1) {
		vec2 cell_index = floor(grid_pos);   // integer index of the cell

		// level at the cell centre (used for the Bayer modulation and the shift); the dot itself
		// is thresholded with the level of each pixel (pixel_level)
		float cell_level = compress_level(cell_gray * REMAP_SCALE + REMAP_OFFSET);

		// strength of the Bayer modulation: linear ramp from 0 (at hybrid_start) to 1 (at gray 1.0)
		float bayer_amount = linear_ramp(HYBRID_START, 1.0, cell_gray);

		if (bayer_amount > 0.0 || use_dot_shift == 1) {
			// Bayer cell of this grid cell: index modulo 16 on both axes, rank in ]0, 1[
			ivec2 bayer_index = ivec2(mod(cell_index, 16.0));
			float bayer_value = (BAYER_16X16[bayer_index.y * 16 + bayer_index.x] + 0.5) / 256.0;
			float bayer_rank = mix(step(0.5, bayer_value), bayer_value, BAYER_RANK_SOFTNESS);

			// --- Bayer modulation: the dot size is driven by the Bayer cell, as a CONSTANT
			// added to the blurred dot mask (the radius wanted once thresholded) ---
			if (use_bayer == 1 && bayer_amount > 0.0) {
				mask_offset = hybrid_dot_radius(level, cell_gray, bayer_amount, bayer_rank) - raw_dot_radius(level);
			}

			// --- dot shift: preset positions, repeated every 10 cells ---
			if (use_dot_shift == 1) {
				// radius of the dot of this cell (level taken at the cell centre)
				float cell_dot_radius = (use_bayer == 1 && bayer_amount > 0.0)
				                      ? hybrid_dot_radius(cell_level, cell_gray, bayer_amount, bayer_rank)
				                      : clamp(raw_dot_radius(cell_level), 0.0, 1.0);
				float cell_radius = min(SQRT_HALF * max(cell_dot_radius, 0.0), 0.5);

				vec2 block_10 = floor(mod(grid_pos, 10.0));                               // cell position in a 10 x 10 block
				float shift_x_value = float(SHIFT_X_BY_ROW[(1 + int(block_10.y)) % 10]);
				float shift_y_value = float(SHIFT_Y_BY_COLUMN[(1 + int(block_10.x)) % 10]);
				float shift_x_dir = (shift_x_value - 5.5) / 4.5;   // 1 -> -1 (left),  10 -> +1 (right)
				float shift_y_dir = (shift_y_value - 5.5) / 4.5;   // 1 -> -1 (top),   10 -> +1 (bottom)

				// available travel = half a cell minus the dot radius: the dot can reach the edge.
				// y: the cell coordinate grows upwards, hence the minus sign.
				// shift strength: 0 at shift_start, maximal (dot against the edge) at shift_end
				float shift_amount = linear_ramp(SHIFT_START, SHIFT_END, cell_gray);
				dot_shift = vec2(shift_x_dir, -shift_y_dir) * max(0.5 - cell_radius, 0.0) * shift_amount;
			}
		}
	}

	// dot mask: 1 at the dot centre, 0 in the cell corners
	float distance_to_dot = length(cell_pos - dot_shift) / SQRT_HALF;
	float dot_mask = 1.0 - distance_to_dot + mask_offset;

	// blurred dot (DOT_BLUR = 1.0); the level is remapped to keep pure black / white at the extremes
	float blur_half_width = max(DOT_BLUR_HALF_WIDTH, 1e-4);
	float blurred_level = mix(-blur_half_width, 1.0 + blur_half_width, level);
	float screen_gray = smoothstep(dot_mask - blur_half_width, dot_mask + blur_half_width, blurred_level);

	// --- final threshold: the blurred screen is compared to the level to get a crisp output,
	// pure black and white only ---
	screen_gray = step(level, screen_gray);
	return screen_gray;
}


void main() {

	//use_bayer = 1;
	//use_dot_shift = 1;

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = -screen_angle; 

	if (uv_coord.x > 0.0) {

			// image sample
		float pixel_gray = texture(image, uv_coord).r;
		float raw_level = pixel_gray * REMAP_SCALE + REMAP_OFFSET;   // uncompressed level (Euclidean screen)

		// grid: one unit = one cell, rotated by the screen angle
		vec2 grid_scale = ruling * format / inch_to_mm;           // number of cells along each axis
		vec2 grid_pos = (uv_coord - 0.5) * grid_scale * rot(screen_angle);
		vec2 cell_pos = fract(grid_pos) - 0.5;                       // position inside the cell, [-0.5, 0.5]
		mat2 inverse_rotation = transpose(rot(screen_angle));


		if (raw_level >  HYBRID_START) {

			// LIGHT ZONE
			float light_cell_gray = texture(image, ((floor(grid_pos) + 0.5) * inverse_rotation) / grid_scale + 0.5).r;
			gris = blurred_dot_screen(grid_pos, light_cell_gray, compress_level(raw_level));
		
		} else if (raw_level < HYBRID_START && raw_level < 1.0 - HYBRID_START) {
		
			// DARK ZONE
			float dark_cell_gray = texture(image, (floor(grid_pos + 0.5) * inverse_rotation) / grid_scale + 0.5).r;
			float dark_pixel_level = compress_level((1.0 - pixel_gray) * REMAP_SCALE + REMAP_OFFSET);
			gris = 1.0 - blurred_dot_screen(grid_pos + 0.5, 1.0 - dark_cell_gray, dark_pixel_level);
	
		} else {

			// EUCLIDEAN ZONE
			float cosine_x = EUCLIDEAN_AMPLITUDE * cos(6.28318531 * cell_pos.x);
			float cosine_y = EUCLIDEAN_AMPLITUDE * cos(6.28318531 * cell_pos.y);
			float euclidean_mask = 0.5 + cosine_x + cosine_y;    // centred on 0.5 to compare with the level
			gris = step(euclidean_mask, raw_level);       // white when the level exceeds the mask			
		}

	}


  fragColor = gris;
}