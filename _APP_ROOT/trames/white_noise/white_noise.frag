#version 300 es
precision highp float;

uniform sampler2D image;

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

# define magic_number 3.0


float sampleImageAverage(vec2 coord, vec2 lod) {
    vec2 texel = 1.0 / vec2(textureSize(image, 0));
    texel = .5 / lod;
    vec2 dx = vec2(texel.x, 0.0);
    vec2 dy = vec2(0.0, texel.y);

    float c  = textureLod(image, coord, 0.0).r;
    float l  = textureLod(image, coord - dx, 0.0).r;
    float r  = textureLod(image, coord + dx, 0.0).r;
    float u  = textureLod(image, coord - dy, 0.0).r;
    float d  = textureLod(image, coord + dy, 0.0).r;
    float ul = textureLod(image, coord - dx - dy, 0.0).r;
    float ur = textureLod(image, coord + dx - dy, 0.0).r;
    float dl = textureLod(image, coord - dx + dy, 0.0).r;
    float dr = textureLod(image, coord + dx + dy, 0.0).r;

    return (
        4.0 * c +
        2.0 * (l + r + u + d) +
        ul + ur + dl + dr
    ) / 16.0;
}


void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {


	    // transformed coordinates
		vec2 lod = format / inch_to_mm * ruling * magic_number;
	    vec2 p   = lod * uv_coord ;

	    // lod *= 2.;
	   	vec2 uv_pixel = (floor(uv_coord*lod)+0.5)/lod;

	    // MAP IMAGE VALUE TO BLUE SCREEN GRID
		float valeur = sampleImageAverage(uv_pixel, lod);
		float trame = hash12(floor(p));

		trame = step(trame, valeur);
		gris = trame;


		if (valeur <= 0.005) {
			gris = 0.;
		} if (valeur >= 0.99) {
			gris = 1.;
		}

		/*if (uv.x > 0.33) {
			gris = valeur;
			
		}

		if (uv.x > 0.66) {
			
			gris = step(0.5, valeur);

			
		}*/
	}


  fragColor = gris;
}