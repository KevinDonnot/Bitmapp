#version 300 es
precision highp float;

uniform sampler2D image;
uniform float ruling;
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


void main() {

	float valeur_flou = 30.;
	
	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);


	if (uv_coord.x > 0.0) {

		// Rayon en fraction de la largeur du format (sans scale)
		float rayon_format = 1. / format.x / inch_to_mm / ruling * valeur_flou;

		// -> pixels image -> pixels canvas
		float rayon_px = rayon_format * image_width * scale;

		// -> uv, axe par axe : même distance en pixels sur x et y
		vec2 pas_uv = vec2(rayon_px) / vec2(canvas_width, canvas_height);

		gris = blur(image, uv, pas_uv, 33).r;
		gris = step(0.5, gris);
	}


  fragColor = gris;
}