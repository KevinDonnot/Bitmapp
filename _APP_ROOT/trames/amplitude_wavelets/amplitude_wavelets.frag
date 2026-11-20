#version 300 es
precision mediump float;


uniform sampler2D image, custom_pattern;
uniform float ruling;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

in vec2 uv;
out float fragColor;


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


void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
    screen_angle = -screen_angle;

	if (uv_coord.x > 0.0) {
	
		// image sample
	 	gris = 1. - texture(image, uv_coord).r;
		gris *= 0.705;
		gris += 0.0;

		// grid
		vec2 p = (uv_coord-.5) * ruling * format/inch_to_mm * rot(screen_angle);
		p.x += floor(mod(p.y,2.))/2.;
		p = (p-.5);
		vec2 cell = fract(p)-.5;

		/////////////////////////////////////////
		/////////////////////////////////////////
		// CERCLE
		float trame = 0.;
		trame = length(cell)-gris; 
		gris = step(0., trame);

	}

	fragColor = gris;

}