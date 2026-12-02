#version 300 es
precision mediump float;

// SCREEN BASED ON GABOR NOISE: THE IMAGE IS COMPARED WITH A SINUSOIDAL NOISE.

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_frequency_scale = 0.05;

// BLACKENED GABOR NOISE.
// https://github.com/victor-shepardson/webgl-gabor-noise AND https://www.shadertoy.com/view/7X2SWW
float gabor_noise(vec2 coord) {
	const float wave_frequency = 8.0;
	vec2 grid_cell = floor(coord);
	vec2 smooth_position = coord - grid_cell;
	smooth_position *= smooth_position * (3.0 - 2.0 * smooth_position);

	// EACH GRID CORNER CARRIES A SINE WAVE WITH A RANDOM DIRECTION.
	float bottom_left = sin(wave_frequency * dot(coord, hash_2d_to_2d(grid_cell)));
	float bottom_right = sin(wave_frequency * dot(coord, hash_2d_to_2d(grid_cell + vec2(1, 0))));
	float top_left = sin(wave_frequency * dot(coord, hash_2d_to_2d(grid_cell + vec2(0, 1))));
	float top_right = sin(wave_frequency * dot(coord, hash_2d_to_2d(grid_cell + vec2(1, 1))));

	return mix(mix(bottom_left, bottom_right, smooth_position.x),
	           mix(top_left, top_right, smooth_position.x), smooth_position.y);
}

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k) - 0.85398163;

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 noise_coord = image_uv * format * ruling * noise_frequency_scale;
	noise_coord *= rotation_matrix(screen_angle);
	noise_coord += float(color_id) * 100.0;

	float image_gray = texture(image, image_uv).r;
	float screen_threshold = 1.0;
	screen_threshold += gabor_noise(noise_coord);
	screen_threshold *= 0.5;

	fragColor = step(screen_threshold, image_gray);
}
