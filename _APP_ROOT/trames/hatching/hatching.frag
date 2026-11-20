#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D hatching_mask;

in vec2 uv;
out float fragColor;

uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;
///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

# define magic_number 2.0

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);
	
	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = -screen_angle;

	if (uv_coord.x > 0.0) {

		
		// image sample
		float valeur = texture(image, uv_coord).r;
		valeur *= 0.82;
		valeur += 0.099;
		
		// grid
		vec2 p = (uv_coord-.5) * ruling * format/inch_to_mm  / magic_number;
		p = p * rot(screen_angle);
		vec2 cell = fract(p)-.5;

		float trame = 0.;
		trame = texture(hatching_mask, cell+.5).r;
		trame = step(trame, valeur);
		gris = trame;
	}


  fragColor = gris;
}