#version 300 es
precision highp float;

// EUCLIDEAN (ROUND DOT) SCREEN: SUM OF TWO ORTHOGONAL COSINE WAVES COMPARED WITH THE IMAGE.

uniform sampler2D image;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float pi = 3.14159265358979323846264338327950288;

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float sin_angle = sin(screen_angle);
	float cos_angle = cos(screen_angle);

	float image_gray = texture(image, image_uv).r;
	vec2 wave_coord = image_uv * format / inch_to_mm * pi * 2.0; // ONE WAVE PERIOD = ONE CELL

	// TWO ORTHOGONAL COSINE WAVES, ROTATED BY THE SCREEN ANGLE.
	float wave_u = 0.275 * cos((wave_coord.x * sin_angle + wave_coord.y * cos_angle) * ruling);
	float wave_v = 0.275 * cos((wave_coord.x * cos_angle - wave_coord.y * sin_angle) * ruling);

	float screen_threshold = wave_u + wave_v;
	screen_threshold *= 0.895;
	screen_threshold += 0.5;

	fragColor = step(1.0, image_gray + screen_threshold);
}
