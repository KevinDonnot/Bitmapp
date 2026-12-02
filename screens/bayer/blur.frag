#version 300 es
precision mediump float;

// SECOND PASS OF THE BAYER SCREEN: RE-BINARISES THE SCREEN TEXTURE (THRESHOLD AT 0.5).
// NOTE: THE TEXTURE IS READ WITH THE VIEWPORT UV, NOT WITH THE IMAGE UV.

uniform sampler2D image;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	fragColor = step(0.5, texture(image, uv).r);
}
