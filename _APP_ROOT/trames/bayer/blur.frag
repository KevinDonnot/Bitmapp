#version 300 es
precision mediump float;

uniform sampler2D image;
uniform float ruling, fusion;
uniform int export_mode;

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

# define magic_number 2.

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	//vec2 lod = format/inch_to_mm*ruling / 500.;


	if (uv_coord.x > 0.0) {
		if (fusion > 0.0) {
			//float flou = mix(0., 100., fusion);
			
			//float valeur_flou = 100. * fusion;
			//vec2 view_aspect = vec2(canvas_width/canvas_height, canvas_height/canvas_width);
			//gris = blur(image, uv, 1. / format/inch_to_mm/ruling*scale*valeur_flou, 40).r;
			//gris = blur(image, uv, (1. / format.x/inch_to_mm/ruling*scale*valeur_flou), 36).r;
		
			/*if (export_mode == 1) {
				gris = blured_texture_fort(image, uv, lod.x*flou, 16., 16.);
			}
			if (export_mode == 0) {
				gris = blured_texture_fort(image, uv, scale*lod.x*flou, 16., 16.);
			}*/
			gris = texture(image, uv).r;
		} else {
			gris = texture(image, uv).r;
		}

		
		gris = step(0.5, gris);
	}


  	fragColor = gris;
}