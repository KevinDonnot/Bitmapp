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

# define magic_number 0.05

/////// PERLIN
//SOURCE : https://www.shadertoy.com/view/fsf3DN

vec2 randDir(vec2 id) {
    float a = hash12(id)*6.28319;
    return vec2(cos(a), sin(a));
}

vec2 smootherstep(vec2 x) {
    return x*x*x*(x*(6.*x-15.)+10.);
}

float perlin(vec2 coord) {
    vec2 gridId = floor(coord);
    vec2 gridUv = fract(coord);
    
    vec2 bottomLeft = gridUv;
    vec2 bottomRight = gridUv-vec2(1, 0);
    vec2 topLeft = gridUv-vec2(0, 1);
    vec2 topRight = gridUv-vec2(1, 1);
    
    vec2 gridUvSmooth = smootherstep(gridUv);
    float lerp1 = mix(dot(bottomLeft, randDir(gridId)), dot(bottomRight, randDir(gridId+vec2(1, 0))), gridUvSmooth.x);
    float lerp2 = mix(dot(topLeft, randDir(gridId+vec2(0, 1))), dot(topRight, randDir(gridId+vec2(1, 1))), gridUvSmooth.x);
    
    return mix(lerp1, lerp2, gridUvSmooth.y);
}


////////////////////////

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {
		
		vec2 noise_coord = uv_coord * format * ruling * magic_number;

		noise_coord *= rot(0.7854); // PI/4 = 45 degs
		noise_coord += color_id*100.0;

		float valeur = texture(image, uv_coord).r;
		float trame = 1.0;
		trame += perlin(noise_coord);
		trame *= 0.84;
		trame -= 0.35;

		// LINES
		trame = smoothstep(0.0 , 0.5, trame) * (1.0 - smoothstep(0.5, 1.0, trame));
		trame -= 0.004;
		trame = trame * trame * trame;
		trame *= 0.998;
		trame += 0.001;
		
		gris = step(trame, valeur);		
	}


  fragColor = gris;
}