#version 300 es
precision mediump float;

// EUCLIDEAN LINE SCREEN: A SINGLE COSINE WAVE COMPARED WITH THE IMAGE.
// (THIS IS THE EUCLID_ELLIPTIC SCREEN WITH THE ELLIPSE FULLY STRETCHED: ONLY ONE WAVE REMAINS.)

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float two_pi = 6.28318530718;
const float quarter_turn = 1.57079632679;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float line_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k) + quarter_turn;
	float sin_angle = sin(line_angle);
	float cos_angle = cos(line_angle);

	float image_gray = texture(image, image_uv).r;
	vec2 wave_coord = image_uv * format / inch_to_mm * two_pi; // ONE WAVE PERIOD = ONE LINE

	float screen_threshold = 0.275 * cos((wave_coord.x * cos_angle - wave_coord.y * sin_angle) * ruling);
	screen_threshold *= 2.0;
	screen_threshold *= 0.895;
	screen_threshold += 0.5;

	fragColor = step(1.0, image_gray + screen_threshold);
}
