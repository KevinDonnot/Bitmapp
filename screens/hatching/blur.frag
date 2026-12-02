#version 300 es
precision highp float;

// SECOND PASS OF THE HATCHING SCREEN: BLURS THE SCREEN TEXTURE, THEN RE-BINARISES IT (THRESHOLD AT 0.5).
// THE BLUR RADIUS IS EXPRESSED IN PAPER UNITS, SO IT FOLLOWS THE RULING AND THE ZOOM.

uniform sampler2D image;
uniform float ruling;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float blur_amount = 30.0;
const int blur_sample_count = 33;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	// RADIUS AS A FRACTION OF THE FORMAT WIDTH (WITHOUT ZOOM).
	float radius_in_format_width = 1. / format.x / inch_to_mm / ruling * blur_amount;

	// -> IMAGE PIXELS -> CANVAS PIXELS
	float radius_in_canvas_pixels = radius_in_format_width * image_width * scale;

	// -> UV, AXIS BY AXIS: THE SAME DISTANCE IN PIXELS ALONG X AND Y
	vec2 blur_uv_step = vec2(radius_in_canvas_pixels) / vec2(canvas_width, canvas_height);

	float blurred_gray = gaussian_blur_red(image, uv, blur_uv_step, blur_sample_count);
	fragColor = step(0.5, blurred_gray);
}
