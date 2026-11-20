#version 300 es
precision mediump float;




uniform sampler2D image;
uniform sampler2D mask;
uniform float ruling;
uniform float type;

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

in vec2 uv;
out float fragColor;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

# define magic_number 0.05

///////////////////////////////////////////////////////////////////
// GABOR NOIRSE
// https://github.com/victor-shepardson/webgl-gabor-noise
//	https://www.shadertoy.com/view/7X2SWW

float gabor12(vec2 p) {
    const float kF = 8.0;
    vec2 i = floor(p);
	vec2 f = p - i;
    f *= f * (3.0 - 2.0 * f);
    return mix(mix(sin(kF * dot(p, hash22(i + vec2(0, 0)))),
               	   sin(kF * dot(p, hash22(i + vec2(1, 0)))), f.x),
               mix(sin(kF * dot(p, hash22(i + vec2(0, 1)))),
               	   sin(kF * dot(p, hash22(i + vec2(1, 1)))), f.x), f.y);
}



////////////////////////

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);
	float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
	screen_angle = -screen_angle - 0.85398163;

	if (uv_coord.x > 0.0) {
		
		vec2 noise_coord = uv_coord * format * ruling * magic_number;
		noise_coord *= rot(screen_angle);
		noise_coord += float(color_id)*100.0;

		float valeur = texture(image, uv_coord).r;
		float trame = 1.0;
		trame += gabor12(noise_coord);
		trame *= 0.5;
		
		gris = step(trame, valeur);
		
	}

  fragColor = gris;
}