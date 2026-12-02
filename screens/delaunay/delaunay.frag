#version 300 es
precision mediump float;

// DELAUNAY-LIKE SCREEN: A TILED TEXTURE (MASK) IS USED AS THE THRESHOLD PATTERN.

uniform sampler2D image;
uniform sampler2D mask;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float pattern_frequency_scale = 0.0005;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float image_gray = texture(image, image_uv).r;

	// TILED PATTERN; EACH COLOR CHANNEL IS SHIFTED TO DECORRELATE THE SCREENS.
	vec2 pattern_coord = image_uv * format * ruling * pattern_frequency_scale;
	pattern_coord += color_id * 0.1;

	float screen_threshold = 1.0 - texture(mask, fract(pattern_coord)).r;
	screen_threshold *= 1.05;
	screen_threshold -= 0.01;

	fragColor = step(screen_threshold, image_gray);
}
