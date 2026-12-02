#version 300 es
precision mediump float;

// EUCLIDEAN SCREEN WITH ELLIPTIC DOTS: TWO ORTHOGONAL COSINE WAVES OF UNEQUAL WEIGHT.
// ELLIPTIC = 0: ROUND DOTS (BOTH WAVES EQUAL) ... ELLIPTIC = 1: LINES (A SINGLE WAVE).

uniform sampler2D image;
uniform float ruling, elliptic;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float two_pi = 6.28318530718;

void main() {
	vec2 image_uv = process_uv(uv);
	float screen_angle = -get_screen_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);

	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float sin_angle = sin(screen_angle);
	float cos_angle = cos(screen_angle);

	// WEIGHT OF EACH WAVE AND GLOBAL GAIN: THEY ONLY DEPEND ON THE "ELLIPTIC" SETTING.
	float weight_u = 1.0 - max(0.0, -elliptic);
	float weight_v = 1.0 - max(0.0, elliptic);
	float wave_gain = 2.0 - (1.0 - elliptic);
	float ellipse_mix = abs(elliptic - 0.5) * 2.0;
	ellipse_mix = ellipse_mix * ellipse_mix;

	float image_gray = texture(image, image_uv).r;
	vec2 wave_coord = image_uv * format / inch_to_mm * two_pi; // ONE WAVE PERIOD = ONE CELL

	float wave_u = 0.275 * cos((wave_coord.x * sin_angle + wave_coord.y * cos_angle) * ruling);
	float wave_v = 0.275 * cos((wave_coord.x * cos_angle - wave_coord.y * sin_angle) * ruling);

	float screen_threshold = wave_u * weight_u + wave_v * weight_v;
	screen_threshold *= wave_gain;
	screen_threshold *= 0.895;
	screen_threshold += 0.5;

	// STRETCHES THE THRESHOLD SO THAT THE DOTS REACH PURE BLACK / PURE WHITE, MORE AND MORE WHEN ELLIPTIC -> 0 OR 1.
	float stretched_threshold = remap_range(screen_threshold, -0.063, 1.063, 0.0, 1.0);
	screen_threshold = mix(stretched_threshold, screen_threshold, ellipse_mix);

	fragColor = step(1.0, image_gray + screen_threshold);
}
