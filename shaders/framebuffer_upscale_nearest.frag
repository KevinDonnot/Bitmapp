#version 300 es
precision mediump float;

// UPSCALE OF A SCREEN RESULT TO THE DISPLAY: THE RESULT IS READ AT THE POSITION OF THE PIXEL (NEAREST
// NEIGHBOUR, NO INTERPOLATION). "FUSION" > 0 BLURS THE RESULT FIRST SO THAT THE BLACK DOTS MERGE, AS INK DOES.

uniform sampler2D image;
uniform float fusion;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float fusion_to_blur_radius = 0.8;
const float blur_direction_count = 16.;
const float blur_ring_count = 16.;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	float sampled_value = 0.;
	if (fusion > 0.0) {
		sampled_value = radial_blur(image, image_uv, fusion * fusion_to_blur_radius, blur_direction_count, blur_ring_count);
	} else {
		sampled_value = texture(image, image_uv).r;
	}

	fragColor = 1.0 - step(sampled_value, 0.5);
}
