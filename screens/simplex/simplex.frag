#version 300 es
precision mediump float;

// SIMPLEX-NOISE SCREEN: THE IMAGE IS COMPARED WITH A ROTATED SIMPLEX NOISE.
// SIMPLEX_NOISE() IS DEFINED IN THE HELPER FUNCTIONS (SHADERS/_PROCESS_UV.FRAG).

uniform sampler2D image;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_frequency_scale = 0.06;
const float noise_rotation_angle = 0.7854; // ABOUT 45 DEGREES

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 noise_coord = image_uv * format * ruling * noise_frequency_scale;
	noise_coord *= rotation_matrix(noise_rotation_angle);
	noise_coord += color_id * 100.0;

	float image_gray = texture(image, image_uv).r;

	float screen_threshold = 1.0;
	screen_threshold += simplex_noise(noise_coord);
	screen_threshold *= 0.5;

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE.
	if (image_gray <= 0.005) {
		output_value = 0.0;
	} else if (image_gray >= 0.998) {
		output_value = 1.0;
	}

	fragColor = output_value;
}
