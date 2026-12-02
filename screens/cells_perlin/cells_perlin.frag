#version 300 es
precision mediump float;

// SCREEN MADE OF PERLIN-NOISE CONTOUR LINES ("CELLS"): THE IMAGE IS COMPARED WITH A RIDGE PROFILE OF THE NOISE.

uniform sampler2D image;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_frequency_scale = 0.05;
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
	screen_threshold += perlin_noise(noise_coord);
	screen_threshold *= 0.84;
	screen_threshold -= 0.35;

	// LINES: BELL-SHAPED PROFILE AROUND THE MIDDLE OF THE NOISE RANGE.
	screen_threshold = smoothstep(0.0, 0.5, screen_threshold) * (1.0 - smoothstep(0.5, 1.0, screen_threshold));
	screen_threshold -= 0.004;
	screen_threshold = screen_threshold * screen_threshold * screen_threshold;
	screen_threshold *= 0.998;
	screen_threshold += 0.001;

	fragColor = step(screen_threshold, image_gray);
}
