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

# define magic_number 3. // 1000./64

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {

		// transformed coordinates
		vec2 lod = format / inch_to_mm * ruling ;
	    vec2 p = lod * uv_coord / 128. * magic_number;
	    
	    // MAP IMAGE VALUE TO BLUE SCREEN GRID
	    vec2 uv_pixel = uv_coord;
	    uv_pixel = (floor(uv_pixel*lod) + 0.5)/lod;
	   	//uv_pixel = inverse_process_uv(uv_pixel);

		float valeur = texture(image, uv_pixel).r;
		float trame = texture(mask, fract(p)).r;
	
		//inverse_process_uv(p)
		trame = step(trame, valeur);
		gris = trame;
		

		// RAMENER AU NOIR ET BLANC_PUR
		if (valeur <= 0.005) {
			gris = 0.;
		} if (valeur >= 0.94) {
			gris = 1.;
		}

		//gris = texture(image, uv).r
	}


  fragColor = gris;
}