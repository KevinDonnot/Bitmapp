#version 300 es
precision mediump float;

// STOCHASTIC SCREEN: THE IMAGE, SAMPLED ONCE PER CELL, IS COMPARED WITH A TILED BLUE NOISE TEXTURE.

uniform sampler2D image;
uniform sampler2D mask; // BLUE NOISE
uniform float ruling;

in vec2 uv;
out float fragColor;

/* {{ HELPER FUNCTIONS }} */

const float noise_scale = 3.0; // 1000. / 64
const float noise_texture_size = 128.0;

void main() {
	vec2 image_uv = process_uv(uv);
	if (!is_inside_image(image_uv)) {
		fragColor = outside_zone_value;
		return;
	}

	vec2 cells_per_image = format / inch_to_mm * ruling;

	// THE IMAGE IS SAMPLED AT THE CENTRE OF EACH CELL.
	vec2 cell_center_uv = image_uv;
	cell_center_uv = (floor(cell_center_uv * cells_per_image) + 0.5) / cells_per_image;
	float image_gray = texture(image, cell_center_uv).r;

	vec2 noise_coord = cells_per_image * image_uv / noise_texture_size * noise_scale;
	float screen_threshold = texture(mask, fract(noise_coord)).r;

	float output_value = step(screen_threshold, image_gray);

	// RETURN TO PURE BLACK AND WHITE.
	if (image_gray <= 0.005) {
		output_value = 0.0;
	} else if (image_gray >= 0.94) {
		output_value = 1.0;
	}

	fragColor = output_value;
}
