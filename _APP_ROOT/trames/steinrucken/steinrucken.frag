#version 300 es
precision mediump float;

uniform sampler2D image;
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

in vec2 uv;
out float fragColor;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

# define magic_number 0.025


///////////////////////////////////////////////////////////////////
// https://www.shadertoy.com/view/wsBfzK
// use scale = 1.24 for best results
float wavelet12(vec2 p, float phase, float scale) {
    float d = 0.0, s = 1.0, m = 0.0, a;
    for (float i = 0.0; i < 4.0; ++i) {
    	vec2 q = p * s;
    	vec2 g = fract(floor(q) * vec2(123.34, 233.53));
    	g += dot(g, g + 23.234);
    	a = fract(g.x * g.y) * 1e3;// + z * (mod(g.x + g.y, 2.0) - 1.0); // add vorticity
        q = (fract(q) - 0.5) * mat2(cos(a), -sin(a), sin(a), cos(a));
        d += sin(q.x * 10.0 + phase) * smoothstep(0.25, 0.0, dot(q, q)) / s;
        p = p * mat2(0.54, -0.84, 0.84, 0.54) + i;
        m += 1.0 / s;
        s *= scale;
    }
    return d / m;
}


////////////////////////

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {
		
		vec2 noise_coord = uv_coord * format * ruling * magic_number;
		
		noise_coord *= rot(0.7854*color_id); // PI/4 = 45 degs
		noise_coord += color_id*100.0;


		float valeur = texture(image, uv_coord).r;
		
		float trame = 1.0;
	    trame += wavelet12(noise_coord, 0.0, 1.24);
	    trame *= 0.8;
	    trame -= 0.25;
		
		
		gris = step(trame, valeur);

		/*if (valeur >= 0.995) {
			gris = 1.0;
		} else if (valeur <= 0.005) {
			gris = 0.0;
		}*/

		// RAMENER AU NOIR ET BLANC_PUR
	    if (valeur <= 0.005) {
	      gris = 0.;
	    } if (valeur >= 0.97) {
	      gris = 1.;
	    }
		//gris = trame;
		
	}


  fragColor = gris;
}