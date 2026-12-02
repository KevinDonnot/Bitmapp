#version 300 es
precision mediump float;

// UPSCALE OF A SCREEN RESULT TO THE DISPLAY WITH A BICUBIC LAGRANGE INTERPOLATION (4 X 4 TEXELS),
// THEN THRESHOLD AT 0.5 TO GET PURE BLACK AND WHITE.
// https://www.shadertoy.com/view/MllSzX

uniform sampler2D image;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

// POSITIONS OF THE 4 INTERPOLATION NODES (IN TEXELS, RELATIVE TO THE TEXEL ON THE LEFT / TOP OF THE POINT).
const float node_0 = -1.0;
const float node_1 =  0.0;
const float node_2 =  1.0;
const float node_3 =  2.0;

// WEIGHTS OF THE 4 NODES OF A CUBIC LAGRANGE INTERPOLATION AT POSITION T IN [0, 1].
// COMPUTED ONCE PER AXIS (THE ORIGINAL RECOMPUTED THEM FOR EACH OF THE 5 INTERPOLATIONS).
vec4 lagrange_weights(float t) {
	return vec4(
		(t - node_1) / (node_0 - node_1) * (t - node_2) / (node_0 - node_2) * (t - node_3) / (node_0 - node_3),
		(t - node_0) / (node_1 - node_0) * (t - node_2) / (node_1 - node_2) * (t - node_3) / (node_1 - node_3),
		(t - node_0) / (node_2 - node_0) * (t - node_1) / (node_2 - node_1) * (t - node_3) / (node_2 - node_3),
		(t - node_0) / (node_3 - node_0) * (t - node_1) / (node_3 - node_1) * (t - node_2) / (node_3 - node_2)
	);
}

float lagrange_interpolation(vec4 samples, vec4 weights) {
	return samples.x * weights.x + samples.y * weights.y + samples.z * weights.z + samples.w * weights.w;
}

float bicubic_sample(vec2 sample_uv) {
	vec2 texel_size = 1.0 / format;

	vec2 texel_position = sample_uv * format + 0.5;
	vec2 position_in_texel = fract(texel_position);
	vec2 first_texel_uv = floor(texel_position) / format - 0.5 * texel_size;

	vec4 weights_x = lagrange_weights(position_in_texel.x);
	vec4 weights_y = lagrange_weights(position_in_texel.y);

	// INTERPOLATE EACH OF THE 4 ROWS HORIZONTALLY...
	vec4 row_values;
	for (int row = 0; row < 4; row++) {
		vec4 row_samples;
		for (int column = 0; column < 4; column++) {
			vec2 texel_offset = vec2(float(column - 1), float(row - 1)) * texel_size;
			row_samples[column] = texture(image, first_texel_uv + texel_offset).r;
		}
		row_values[row] = lagrange_interpolation(row_samples, weights_x);
	}

	// ... THEN THE 4 RESULTS VERTICALLY.
	return lagrange_interpolation(row_values, weights_y);
}

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	fragColor = 1.0 - step(bicubic_sample(image_uv), 0.5);
}
