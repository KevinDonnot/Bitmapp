#version 300 es
precision mediump float;

// PHASOR NOISE SCREEN: STRIPES WHOSE DIRECTION FOLLOWS THE IMAGE (ORIENTATION) AND THE SCREEN ANGLE.
// SUM OF ORIENTED GAUSSIAN WAVE PACKETS (IMPULSES) SCATTERED IN A GRID OF CELLS; THE SCREEN IS THE SINE
// OF THE PHASE OF THAT SUM. https://www.shadertoy.com/view/NsdGz2

uniform sampler2D image;
uniform float ruling, orientation, double_mode;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_id;
uniform int color_count;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float two_pi = 6.283185;
const uint max_uint = 0xffffffffu;
const float wave_frequency = 20.0;
const float cell_size = 0.0666667;
const int impulses_per_cell = 10;
const float noise_frequency_scale = 0.002;
const float quarter_turn = 1.57079632679;

// HASH OF TWO INTEGERS (PCG).
uvec2 pcg_hash_2d(uvec2 value) {
	value = value * 1664525u + 1013904223u;
	value.x += value.y * 1664525u;
	value.y += value.x * 1664525u;
	value = value ^ (value >> 16u);
	value.x += value.y * 1664525u;
	value.y += value.x * 1664525u;
	value = value ^ (value >> 16u);
	return value;
}

float gaussian_pdf_2d(const vec2 position, const float std_dev) {
	float std_dev_sqr = std_dev * std_dev;
	return 0.1591549 / std_dev_sqr * exp(-0.5 * dot(position, position) / std_dev_sqr);
}

float instantaneous_phase(const vec2 position, const float angular_frequency, const vec2 wave_direction, const float initial_phase) {
	return angular_frequency * dot(position, wave_direction) + initial_phase;
}

// ONE IMPULSE: A GAUSSIAN ENVELOPE TIMES A COMPLEX WAVE (COS, SIN OF THE PHASE).
vec2 phasor(vec2 position, float angular_frequency, vec2 wave_direction, float initial_phase, float std_dev) {
	float phase = instantaneous_phase(position, angular_frequency, wave_direction, initial_phase);
	return gaussian_pdf_2d(position, std_dev) * vec2(cos(phase), sin(phase));
}

// SUM OF THE IMPULSES OF ONE CELL. WAVE_DIRECTION IS THE UNIT VECTOR OF THE WAVE DIRECTION.
vec2 phasors_in_cell(const ivec2 cell_index, const vec2 position_in_grid, const float frequency, vec2 wave_direction) {
	uvec2 hash_input = uvec2(cell_index + 1);
	vec2 sum_of_phasors = vec2(0.0);
	const float std_dev = cell_size / 3.;
	for (int impulse = 0; impulse < impulses_per_cell; ++impulse) {
		vec2 impulse_position = vec2(pcg_hash_2d(hash_input)) / float(max_uint);
		vec2 distance_to_impulse = (position_in_grid - impulse_position) * cell_size;
		sum_of_phasors += phasor(distance_to_impulse, frequency * two_pi, wave_direction, 0., std_dev);
		hash_input.x += 227u;
		hash_input.y += 13u;
	}
	return sum_of_phasors;
}

// PHASOR NOISE: SUM OF THE IMPULSES OF THE 3 X 3 CELLS AROUND THE POINT.
vec2 phasor_noise(vec2 position, float frequency, float wave_angle) {
	// COS AND SIN OF THE WAVE ANGLE: COMPUTED ONCE HERE, NOT ONCE PER IMPULSE (90 IMPULSES PER FRAGMENT).
	vec2 wave_direction = vec2(cos(wave_angle), sin(wave_angle));

	vec2 grid_position = position / cell_size;
	ivec2 cell_index = ivec2(grid_position);
	vec2 position_in_cell = grid_position - vec2(cell_index);

	vec2 noise = vec2(0.);
	for (int row = -1; row <= 1; row++) {
		for (int column = -1; column <= 1; column++) {
			noise += phasors_in_cell(cell_index + ivec2(column, row), position_in_cell - vec2(column, row), frequency, wave_direction);
		}
	}
	return noise;
}

void main() {
	vec2 image_uv = process_uv(uv);

	// COMPUTED BEFORE THE EARLY EXIT, AS IN THE ORIGINAL: MOVING IT AFTER MAKES THE LOOPS BELOW ABOUT 12 % SLOWER
	// WITH SWIFTSHADER (THE COMPILER NO LONGER HOISTS THE SAME VALUES).
	float screen_angle = get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = screen_angle + quarter_turn;

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float image_gray = texture(image, image_uv).r;

	vec2 noise_coord = image_uv * format * ruling * noise_frequency_scale;
	noise_coord += float(color_id) * 100.0;

	// THE STRIPES TURN WITH THE GRAY LEVEL OF THE IMAGE.
	float wave_angle = orientation * (image_gray * 3.6) + screen_angle;
	vec2 noise = phasor_noise(noise_coord, wave_frequency, wave_angle);

	float phase = atan(noise.y, noise.x);
	float wave = sin(phase);
	if (double_mode > 0.5) {
		wave *= sin(phase);
		wave *= 2.;
		wave -= 1.;
	}
	wave *= 0.5;
	wave += 0.5;
	float screen_threshold = gain_curve(wave, 0.4);

	fragColor = step(screen_threshold, image_gray);
}
