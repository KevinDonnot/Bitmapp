///////// HELPER FUNCTIONS ///////////////
// CODE SHARED BY EVERY SCREEN SHADER. THE ENGINE INJECTS THIS FILE IN PLACE OF THE
// HELPER FUNCTIONS MARKER OF EACH SHADER.
//
// THIS FILE DECLARES THE UNIFORMS SHARED BY EVERY SCREEN SHADER (BELOW), SO A SHADER MUST NOT DECLARE THEM AGAIN
// (A SECOND DECLARATION IS A COMPILE ERROR). THE ENGINE MUST SET THEM FOR EVERY SCREEN SHADER.

// GEOMETRY OF THE PAGE, OF THE IMAGE AND OF THE OUTPUT ZONE (USED BY PROCESS_UV() AND BY THE SCREENS).
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform int adjust_angle;

#define inch_to_mm 25.4

// VALUE WRITTEN BY A SCREEN SHADER FOR THE FRAGMENTS LOCATED OUTSIDE THE IMAGE ZONE.
const float outside_zone_value = -1.0;


///////////////////////////////////////////////////////////////////////////////
// IMAGE COORDINATES (PAN / ZOOM)
///////////////////////////////////////////////////////////////////////////////

// CONVERTS A VIEWPORT UV INTO A UV OF THE SOURCE IMAGE.
// USE IS_INSIDE_IMAGE() ON THE RESULT: WHEN IT IS FALSE THERE IS NOTHING TO DRAW.
vec2 process_uv(vec2 viewport_uv) {
	// --- UNIFORM-ONLY PART: IDENTICAL FOR EVERY FRAGMENT OF THE DRAW CALL. ---
	vec2 canvas_size = vec2(canvas_width, canvas_height);
	vec2 image_size = vec2(image_width, image_height);
	vec2 image_size_on_canvas = scale * format / (format / image_size);

	// OUTPUT ZONE AS A UV RECTANGLE; ZONE_TOP_LEFT.Y IS THE TOP EDGE (UV.Y GROWS UPWARDS).
	vec2 zone_top_left = vec2(output_zone.x, canvas_height - output_zone.y) / canvas_size;
	vec2 zone_size = output_zone.zw / canvas_size;
	float zone_right = zone_top_left.x + zone_size.x;
	float zone_bottom = zone_top_left.y - zone_size.y;

	vec2 uv_to_image_scale = canvas_size / image_size_on_canvas;
	vec2 pan_offset = input_origin / image_size_on_canvas * scale;

	// --- PER-FRAGMENT PART. ---
	bool is_in_zone = viewport_uv.x > zone_top_left.x && viewport_uv.x < zone_right
	               && viewport_uv.y < zone_top_left.y && viewport_uv.y > zone_bottom;

	vec2 image_uv = vec2(-1.0, -1.0); // X <= 0 MEANS "OUTSIDE THE IMAGE"

	if (is_in_zone) {
		float image_u = (viewport_uv.x - zone_top_left.x) * uv_to_image_scale.x + 1.0;
		image_u += pan_offset.x;
		float image_v = (viewport_uv.y - zone_top_left.y) * uv_to_image_scale.y + 1.0;
		image_v -= pan_offset.y;
		image_uv = vec2(image_u, image_v);
	}

	// THE "+ 1.0" ABOVE AND THIS "- 1.0" ARE DELIBERATE, AND SO IS THEIR PLACEMENT ON BOTH SIDES OF THE
	// IF: THEY REPRODUCE THE ROUNDING OF THE PREVIOUS IMPLEMENTATION, SO THE RENDERED PIXELS STAY
	// STRICTLY IDENTICAL. (A COMPILER IS FREE TO FOLD THEM AWAY WHEN THEY SIT IN A STRAIGHT LINE.)
	image_uv.x -= 1.0;
	return image_uv;
}

// TRUE WHEN PROCESS_UV() FOUND AN IMAGE PIXEL FOR THIS FRAGMENT.
bool is_inside_image(vec2 image_uv) {
	return image_uv.x > 0.0;
}


///////////////////////////////////////////////////////////////////////////////
// SCREEN ANGLE
///////////////////////////////////////////////////////////////////////////////

// ANGLE (RADIANS) OF THE SCREEN TO USE FOR THE CURRENT COLOR CHANNEL.
// GRAY MODE: GRAY_ANGLE / RGB MODE: ONE ANGLE PER CHANNEL / CMYK MODE: ONE ANGLE PER INK.
float get_screen_angle(int color_count, int color_id,
                       float gray_angle,
                       float red_angle, float green_angle, float blue_angle,
                       float cyan_angle, float magenta_angle, float yellow_angle, float black_angle) {
	float screen_angle = gray_angle;

	if (color_count == 3) {
		if (color_id == 0) {
			screen_angle = red_angle;
		} else if (color_id == 1) {
			screen_angle = green_angle;
		} else if (color_id == 2) {
			screen_angle = blue_angle;
		}
	} else if (color_count == 4) {
		if (color_id == 0) {
			screen_angle = cyan_angle;
		} else if (color_id == 1) {
			screen_angle = magenta_angle;
		} else if (color_id == 2) {
			screen_angle = yellow_angle;
		} else if (color_id == 3) {
			screen_angle = black_angle;
		}
	}

	if (adjust_angle == 1) {
		float angle_degrees = degrees(screen_angle);
		float epsilon = 0.001;
		if (abs(angle_degrees - 0.0) < epsilon || abs(angle_degrees - 45.0) < epsilon || abs(angle_degrees - 90.0) < epsilon || abs(angle_degrees - 135.0) < epsilon) {
			angle_degrees += 1.0;
		} else if (abs(angle_degrees - 180.0) < epsilon) {
			angle_degrees -= 1.0;
		}
		screen_angle = radians(angle_degrees);
	}
	return screen_angle;
}


///////////////////////////////////////////////////////////////////////////////
// MATH
///////////////////////////////////////////////////////////////////////////////

// ROTATION MATRIX. THE MATRIX IS APPLIED ON THE RIGHT:
//   POINT * ROTATION_MATRIX(A)   ROTATES THE POINT BY +A
//   ROTATION_MATRIX(A) * POINT   ROTATES THE POINT BY -A (INVERSE ROTATION)
// ITS INVERSE IS ITS TRANSPOSE: COMPUTE IT ONCE, THEN USE TRANSPOSE() INSTEAD OF A SECOND COS/SIN.
mat2 rotation_matrix(float angle_radians) {
	float cos_angle = cos(angle_radians);
	float sin_angle = sin(angle_radians);
	return mat2(cos_angle, -sin_angle, sin_angle, cos_angle);
}

// CONTRAST CURVE: 0 -> 0, 0.5 -> 0.5, 1 -> 1, SYMMETRIC AROUND 0.5.
// EXPONENT > 1 PUSHES THE VALUES AWAY FROM 0.5, EXPONENT < 1 PULLS THEM TOWARDS IT.
float gain_curve(float value, float exponent) {
	float half_curve = 0.5 * pow(2.0 * ((value < 0.5) ? value : 1.0 - value), exponent);
	return (value < 0.5) ? half_curve : 1.0 - half_curve;
}

// LINEAR REMAP OF VALUE FROM [IN_MIN, IN_MAX] TO [OUT_MIN, OUT_MAX].
float remap_range(float value, float in_min, float in_max, float out_min, float out_max) {
	return out_min + (out_max - out_min) * (value - in_min) / (in_max - in_min);
}


///////////////////////////////////////////////////////////////////////////////
// HASHES (MURMUR-BASED, DAVE HOSKINS)
// https://www.shadertoy.com/view/ttc3zr
// NAMING: HASH_<INPUT SIZE>D_TO_<OUTPUT SIZE>D. OUTPUTS ARE IN [0, 1[.
///////////////////////////////////////////////////////////////////////////////

uvec2 murmur_hash_2d_to_2d(uvec2 source) {
	const uint murmur_multiplier = 0x5bd1e995u;
	uvec2 hash_state = uvec2(1190494759u, 2147483647u);
	source *= murmur_multiplier; source ^= source >> 24u; source *= murmur_multiplier;
	hash_state *= murmur_multiplier; hash_state ^= source.x; hash_state *= murmur_multiplier; hash_state ^= source.y;
	hash_state ^= hash_state >> 13u; hash_state *= murmur_multiplier; hash_state ^= hash_state >> 15u;
	return hash_state;
}

vec2 hash_2d_to_2d(vec2 source) {
	uvec2 hash_bits = murmur_hash_2d_to_2d(floatBitsToUint(source));
	return uintBitsToFloat(hash_bits & 0x007fffffu | 0x3f800000u) - 1.0;
}

uint murmur_hash_2d_to_1d(uvec2 source) {
	const uint murmur_multiplier = 0x5bd1e995u;
	uint hash_state = 1190494759u;
	source *= murmur_multiplier; source ^= source >> 24u; source *= murmur_multiplier;
	hash_state *= murmur_multiplier; hash_state ^= source.x; hash_state *= murmur_multiplier; hash_state ^= source.y;
	hash_state ^= hash_state >> 13u; hash_state *= murmur_multiplier; hash_state ^= hash_state >> 15u;
	return hash_state;
}

float hash_2d_to_1d(vec2 source) {
	uint hash_bits = murmur_hash_2d_to_1d(floatBitsToUint(source));
	return uintBitsToFloat(hash_bits & 0x007fffffu | 0x3f800000u) - 1.0;
}

uvec4 murmur_hash_4d_to_4d(uvec4 source) {
	const uint murmur_multiplier = 0x5bd1e995u;
	uvec4 hash_state = uvec4(1190494759u, 2147483647u, 3559788179u, 179424673u);
	source *= murmur_multiplier; source ^= source >> 24u; source *= murmur_multiplier;
	hash_state *= murmur_multiplier; hash_state ^= source.x; hash_state *= murmur_multiplier; hash_state ^= source.y;
	hash_state *= murmur_multiplier; hash_state ^= source.z; hash_state *= murmur_multiplier; hash_state ^= source.w;
	hash_state ^= hash_state >> 13u; hash_state *= murmur_multiplier; hash_state ^= hash_state >> 15u;
	return hash_state;
}

vec4 hash_4d_to_4d(vec4 source) {
	uvec4 hash_bits = murmur_hash_4d_to_4d(floatBitsToUint(source));
	return uintBitsToFloat(hash_bits & 0x007fffffu | 0x3f800000u) - 1.0;
}


///////////////////////////////////////////////////////////////////////////////
// GRADIENT NOISES (VALUE RANGE ABOUT [-1, 1])
///////////////////////////////////////////////////////////////////////////////

// RANDOM UNIT VECTOR ATTACHED TO A GRID POINT.
vec2 random_gradient(vec2 grid_point) {
	float random_angle = hash_2d_to_1d(grid_point) * 6.28319;
	return vec2(cos(random_angle), sin(random_angle));
}

vec2 smootherstep_2d(vec2 x) {
	return x * x * x * (x * (6. * x - 15.) + 10.);
}

// 2D PERLIN NOISE. SOURCE: https://www.shadertoy.com/view/fsf3DN
float perlin_noise(vec2 coord) {
	vec2 grid_cell = floor(coord);
	vec2 cell_position = fract(coord);

	vec2 to_bottom_left = cell_position;
	vec2 to_bottom_right = cell_position - vec2(1, 0);
	vec2 to_top_left = cell_position - vec2(0, 1);
	vec2 to_top_right = cell_position - vec2(1, 1);

	vec2 smooth_position = smootherstep_2d(cell_position);
	float bottom_row = mix(dot(to_bottom_left, random_gradient(grid_cell)), dot(to_bottom_right, random_gradient(grid_cell + vec2(1, 0))), smooth_position.x);
	float top_row = mix(dot(to_top_left, random_gradient(grid_cell + vec2(0, 1))), dot(to_top_right, random_gradient(grid_cell + vec2(1, 1))), smooth_position.x);

	return mix(bottom_row, top_row, smooth_position.y);
}

// 2D SIMPLEX NOISE WHOSE GRADIENTS COME FROM HASH_2D_TO_1D.
float simplex_noise(vec2 coord) {
	const float skew_factor = 0.366025403784439;   // 0.5 * (SQRT(3) - 1)
	const float unskew_factor = 0.211324865405187; // (3 - SQRT(3)) / 6
	const float full_turn = 6.283185307179586;

	// CORNERS OF THE SIMPLEX (TRIANGLE) THAT CONTAINS THE POINT.
	vec2 cell = floor(coord + dot(coord, vec2(skew_factor)));
	vec2 to_corner_0 = coord - cell + dot(cell, vec2(unskew_factor));

	vec2 second_corner_step = (to_corner_0.x > to_corner_0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
	vec2 to_corner_1 = to_corner_0 - second_corner_step + unskew_factor;
	vec2 to_corner_2 = to_corner_0 - 1.0 + 2.0 * unskew_factor;

	// STABLE RANDOM ANGLE FOR EACH CORNER, TURNED INTO A UNIT GRADIENT.
	float angle_0 = hash_2d_to_1d(cell) * full_turn;
	float angle_1 = hash_2d_to_1d(cell + second_corner_step) * full_turn;
	float angle_2 = hash_2d_to_1d(cell + vec2(1.0)) * full_turn;

	vec2 gradient_0 = vec2(cos(angle_0), sin(angle_0));
	vec2 gradient_1 = vec2(cos(angle_1), sin(angle_1));
	vec2 gradient_2 = vec2(cos(angle_2), sin(angle_2));

	// CONTRIBUTION OF EACH CORNER: (0.5 - DISTANCE^2)^4 * (GRADIENT . OFFSET)
	vec3 falloff = max(0.5 - vec3(dot(to_corner_0, to_corner_0), dot(to_corner_1, to_corner_1), dot(to_corner_2, to_corner_2)), 0.0);
	falloff *= falloff;
	falloff *= falloff;

	vec3 gradient_dot_offset = vec3(dot(gradient_0, to_corner_0), dot(gradient_1, to_corner_1), dot(gradient_2, to_corner_2));

	// EMPIRICAL NORMALISATION TO KEEP AN AMPLITUDE CLOSE TO THE ORIGINAL SIMPLEX NOISE.
	return 100.0 * dot(falloff, gradient_dot_offset);
}


///////////////////////////////////////////////////////////////////////////////
// BAYER ORDERED DITHERING
///////////////////////////////////////////////////////////////////////////////

// RANK OF AN INTEGER CELL IN THE BAYER MATRIX OF THE GIVEN ORDER (MATRIX SIDE = 2^ORDER).
// RETURNS AN INTEGER IN [0, 4^ORDER[. THE RANK OF THE MATRIX OF ORDER N IS THE RANK OF THE MATRIX OF
// ORDER M >= N SHIFTED RIGHT BY 2 * (M - N).
int bayer_rank(ivec2 cell, int order) {
	int rank = 0;
	for (int level = 0; level < order; level++) {
		ivec2 low_bits = cell & 1;
		rank = rank * 4 | (low_bits.x ^ low_bits.y) * 2 | low_bits.x;
		cell /= 2;
	}
	return rank;
}


///////////////////////////////////////////////////////////////////////////////
// BLURS
///////////////////////////////////////////////////////////////////////////////

// DISC BLUR OF THE RED CHANNEL: DIRECTION_COUNT DIRECTIONS X RING_COUNT SAMPLES PER DIRECTION,
// PLUS THE CENTRE SAMPLE. RADIUS IS EXPRESSED IN FORMAT UNITS (THE FORMAT IS STRETCHED BACK TO A
// SQUARE, SO THE BLUR IS ISOTROPIC ON PAPER).
// https://www.shadertoy.com/view/Xltfzj
//
// BOTH LOOPS KEEP A FLOATING-POINT COUNTER ON PURPOSE: THE NUMBER OF ITERATIONS THEN DEPENDS ON HOW
// THE COUNTER ROUNDS, AND THIS EXACT BEHAVIOUR IS WHAT THE PREVIOUS VERSION PRODUCED. DO NOT TURN THEM
// INTO INTEGER LOOPS WITHOUT CHECKING THE OUTPUT. THE SUM IS DIVIDED BY RING_COUNT * DIRECTION_COUNT
// ALTHOUGH IT HOLDS ONE MORE SAMPLE (THE CENTRE): THIS TINY BIAS IS ALSO PART OF THE LEGACY OUTPUT.
float radial_blur(sampler2D source_image, vec2 center_uv, float radius, float direction_count, float ring_count) {
	float full_turn = 6.28318530718; // 2 * PI

	vec2 aspect_ratio = vec2(format.x / format.y, 1);
	vec2 uv_radius = radius / format;
	uv_radius /= aspect_ratio;

	float blurred_value = texture(source_image, center_uv).r;

	for (float direction_angle = 0.0; direction_angle < full_turn; direction_angle += full_turn / direction_count) {
		// THE DIRECTION DOES NOT DEPEND ON THE RING: COMPUTED ONCE PER DIRECTION, NOT ONCE PER SAMPLE
		vec2 direction = vec2(cos(direction_angle), sin(direction_angle));
		for (float ring_ratio = 1.0 / ring_count; ring_ratio <= 1.0001; ring_ratio += 1.0 / ring_count) {
			blurred_value += texture(source_image, center_uv + direction * (uv_radius * ring_ratio)).r;
		}
	}

	return blurred_value / (ring_count * direction_count);
}

// GAUSSIAN BLUR OF THE RED CHANNEL, SAMPLED IN THE MIP LEVEL 2 OF THE IMAGE.
// https://www.shadertoy.com/view/ltScRG
// THE KERNEL IS SAMPLE_COUNT / 4 TAPS WIDE ON EACH AXIS (THE MIP LEVEL 2 ALREADY AVERAGES 4 X 4 PIXELS).
float gaussian_blur_red(sampler2D source_image, vec2 center_uv, vec2 uv_step, int sample_count) {
	const int mip_level = 2;
	const int tap_spacing = 1 << mip_level;
	float sigma = float(sample_count) * 0.25;
	float gaussian_normalization = 6.28318530718 * sigma * sigma;
	int taps_per_axis = sample_count / tap_spacing;

	// X = WEIGHTED SUM OF THE RED CHANNEL, Y = SUM OF THE WEIGHTS (ALPHA CHANNEL OF THE TEXTURE).
	vec2 weighted_sum = vec2(0.0);

	for (int row = 0; row < taps_per_axis; row++) {
		for (int column = 0; column < taps_per_axis; column++) {
			vec2 tap_offset = vec2(column, row) * float(tap_spacing) - float(sample_count) / 2.0;
			vec2 normalized_offset = tap_offset / sigma;
			float weight = exp(-0.5 * dot(normalized_offset, normalized_offset)) / gaussian_normalization;
			weighted_sum += weight * textureLod(source_image, center_uv + uv_step * normalized_offset, float(mip_level)).ra;
		}
	}

	return weighted_sum.x / weighted_sum.y;
}
