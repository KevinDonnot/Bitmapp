#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D mask;

in vec2 uv;
out float fragColor;

uniform float ruling;

///////////////////////
uniform vec2 format;
uniform vec2 input_origin;
uniform vec4 output_zone;
uniform float scale;
uniform float canvas_width;
uniform float canvas_height;
uniform float image_width;
uniform float image_height;
uniform float color_id;
uniform int color_count;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

# define magic_number 0.001

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {

		// image sample
		float valeur =  texture(image, uv_coord).r;
		
		// grid
		vec2 p = uv_coord * format * ruling * magic_number;

		p += color_id*0.1;
		vec2 cell = fract(p);
		
		float trame = 1. - texture(mask, cell+.5).r;
		//trame *= 1.1;
		//trame -= 0.05;
		//trame += 0.001;

		trame = step(trame, valeur);
		gris = trame;

		/*if (valeur <= 0.005) {
			gris = 0.;
		} if (valeur >= 0.99) {
			gris = 1.;
		}*/


		if (valeur <= 0.005) {
			gris = 0.;
		} if (valeur >= 0.95) {
			gris = 1.;
		}
	}


  fragColor = gris;
}