#version 300 es
precision mediump float;

// GRAY-LEVEL CORRECTION BEFORE SCREENING: LINEARISATION CURVE, DOT-GAIN COMPENSATION THAT DEPENDS ON THE
// SCREEN RULING, THEN THE FINAL LOOKUP TABLE (256 ENTRIES). FOR A HIGH RULING THE IMAGE IS READ FROM A
// LOWER RESOLUTION MIP LEVEL SO THAT IT MATCHES THE SIZE OF THE DOTS.

uniform sampler2D image;
uniform sampler2D lut;
uniform float ruling;
uniform sampler2D linearisation;
uniform sampler2D dot_compensation_curve;
uniform float dot_compensation_multiplier;
uniform float dot_compensation_base_ruling;
uniform int color_count;

/* {{ HELPER FUNCTIONS }} */

in vec2 uv;
out float fragColor;

#define ruling_reference_width 40.0

void main() {
	bool is_cmyk = color_count == 4;

	// MIP LEVEL OF THE IMAGE: THE HIGHER THE RULING, THE LOWER THE RESOLUTION.
	float physical_ruling = max(ruling, 1.0) * format.x / ruling_reference_width;
	float mip_level = log2(dot_compensation_base_ruling / physical_ruling);
	mip_level = max(0.0, mip_level);

	ivec2 image_size = textureSize(image, 0);
	float max_mip_level = floor(log2(max(float(image_size.x), float(image_size.y))));
	mip_level = clamp(mip_level, 0.0, max_mip_level);

	if (ruling < 5.) {
		mip_level = 0.0;
	}
	float input_gray = textureLod(image, uv, mip_level).r;

	if (is_cmyk) {
		input_gray = 1.0 - input_gray;
	}

	// LINEARISATION. FOR CMYK THE ORIGINAL WRITES GRAY - (GRAY - X), WHICH IS NOT ALWAYS EXACTLY X IN
	// FLOATING POINT: KEPT AS IS SO THAT THE RESULT STAYS IDENTICAL.
	float linear_gray = texture(linearisation, vec2(input_gray, 0)).r;
	if (is_cmyk) {
		linear_gray = input_gray - (input_gray - linear_gray);
	}

	// DOT-GAIN COMPENSATION AS A FUNCTION OF THE SCREEN RULING.
	float compensation_max = texture(dot_compensation_curve, vec2(linear_gray, 0)).r;
	// STRENGTH OF THE CURVE: 1.0 AT THE REFERENCE RULING OF THE PROFILE, < 1 BELOW, > 1 ABOVE (LINEAR),
	// THEN MULTIPLIED BY THE COEFFICIENT OF THE PROFILE.
	float compensation_strength = dot_compensation_multiplier * (ruling / max(dot_compensation_base_ruling, 1.0));
	float compensated_gray = linear_gray + (compensation_max - linear_gray) * compensation_strength;

	float corrected_gray = clamp(compensated_gray, 0.0, 1.0);

	// PURE BLACK AND WHITE ARE KEPT.
	if (input_gray >= 0.995) {
		corrected_gray = 1.0;
	} else if (input_gray <= 0.005) {
		corrected_gray = 0.0;
	}

	int lut_index = int(floor(corrected_gray * 255.));
	fragColor = texelFetch(lut, ivec2(lut_index, 0), 0).r;
}
