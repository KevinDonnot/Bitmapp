#version 300 es
precision mediump float;

// WORMS SCREEN: THE IMAGE IS COMPARED WITH A TILED THRESHOLD MASK, REPEATED OVER THE PAGE.

uniform sampler2D image;
uniform sampler2D mask;
uniform float ruling;
uniform float color_id;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float mask_frequency_scale = 0.0005;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float image_gray = texture(image, image_uv).r;

	vec2 mask_coord = image_uv * format * ruling * mask_frequency_scale;
	mask_coord += color_id * 0.1;
	vec2 position_in_tile = fract(mask_coord);

	// STRETCH THE MASK CONTRAST A LITTLE.
	float screen_threshold = texture(mask, position_in_tile).r;
	screen_threshold *= 1.1;
	screen_threshold -= 0.05;

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE.
	if (image_gray <= 0.005) {
		output_value = 0.;
	}
	if (image_gray >= 0.995) {
		output_value = 1.;
	}

	fragColor = output_value;
}
