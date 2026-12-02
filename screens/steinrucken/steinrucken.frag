#version 300 es
precision mediump float;

// WAVELET-NOISE SCREEN (STEINRUCKEN): THE IMAGE IS COMPARED WITH A SUM OF 4 OCTAVES OF RANDOMLY ROTATED SINE WAVELETS.
// https://www.shadertoy.com/view/wsBfzK  (OCTAVE_SCALE_FACTOR = 1.24 GIVES THE BEST RESULTS)

uniform sampler2D image;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_frequency_scale = 0.025;
const float noise_rotation_angle = 0.7854; // ABOUT 45 DEGREES
const mat2 octave_rotation = mat2(0.54, -0.84, 0.84, 0.54);

float wavelet_noise(vec2 position, float phase, float octave_scale_factor) {
	float wave_sum = 0.0;
	float weight_sum = 0.0;
	float octave_scale = 1.0;

	for (int octave = 0; octave < 4; ++octave) {
		vec2 octave_coord = position * octave_scale;

		// RANDOM ANGLE OF THE WAVELET OF THIS CELL.
		vec2 cell_hash = fract(floor(octave_coord) * vec2(123.34, 233.53));
		cell_hash += dot(cell_hash, cell_hash + 23.234);
		float cell_angle = fract(cell_hash.x * cell_hash.y) * 1e3;

		// COS AND SIN COMPUTED ONCE, NOT ONCE PER MATRIX ENTRY.
		float cos_angle = cos(cell_angle);
		float sin_angle = sin(cell_angle);
		octave_coord = (fract(octave_coord) - 0.5) * mat2(cos_angle, -sin_angle, sin_angle, cos_angle);

		wave_sum += sin(octave_coord.x * 10.0 + phase) * smoothstep(0.25, 0.0, dot(octave_coord, octave_coord)) / octave_scale;
		weight_sum += 1.0 / octave_scale;

		position = position * octave_rotation + float(octave);
		octave_scale *= octave_scale_factor;
	}
	return wave_sum / weight_sum;
}

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 noise_coord = image_uv * format * ruling * noise_frequency_scale;
	noise_coord *= rotation_matrix(noise_rotation_angle * color_id);
	noise_coord += color_id * 100.0;

	float image_gray = texture(image, image_uv).r;

	float screen_threshold = 1.0;
	screen_threshold += wavelet_noise(noise_coord, 0.0, 1.24);
	screen_threshold *= 0.8;
	screen_threshold -= 0.25;

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE (THE TWO TESTS OF THE ORIGINAL ARE INDEPENDENT: THE SECOND ONE WINS).
	if (image_gray <= 0.005) {
		output_value = 0.0;
	}
	if (image_gray >= 0.97) {
		output_value = 1.0;
	}

	fragColor = output_value;
}
