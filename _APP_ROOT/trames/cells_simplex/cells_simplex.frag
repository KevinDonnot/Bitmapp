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


# define magic_number 0.03


///////////////////////////////////////////////////////////////////
// SIMPLEX NOISE 2D avec gradients dérivés de hash12.
float simplex(vec2 v) {
    const float F2 = 0.366025403784439; // 0.5 * (sqrt(3.0) - 1.0)
    const float G2 = 0.211324865405187; // (3.0 - sqrt(3.0)) / 6.0

    vec2 i = floor(v + dot(v, vec2(F2)));
    vec2 x0 = v - i + dot(i, vec2(G2));

    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec2 x1 = x0 - i1 + G2;
    vec2 x2 = x0 - 1.0 + 2.0 * G2;

    // Identifiant stable de chaque sommet de la grille simplex.
    float h0 = hash12(i);
    float h1 = hash12(i + i1);
    float h2 = hash12(i + vec2(1.0));

    // Angle pseudo-aléatoire -> gradient unitaire.
    const float TAU = 6.283185307179586;
    float a0 = h0 * TAU;
    float a1 = h1 * TAU;
    float a2 = h2 * TAU;

    vec2 g0 = vec2(cos(a0), sin(a0));
    vec2 g1 = vec2(cos(a1), sin(a1));
    vec2 g2 = vec2(cos(a2), sin(a2));

    vec3 m = max(
        0.5 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)),
        0.0
    );
    m *= m;
    m *= m;

    vec3 g = vec3(dot(g0, x0), dot(g1, x1), dot(g2, x2));

    // Normalisation empirique pour conserver une amplitude proche
    // du bruit simplex d'origine.
    return 100.0 * dot(m, g);
}
////////////////////////


////////////////////////

void main() {

	float gris = -1.0;
	vec2 uv_coord = process_uv(uv);

	if (uv_coord.x > 0.0) {
		
		vec2 noise_coord = uv_coord * format * ruling * magic_number;
    
    noise_coord *= rot(0.7854); // PI/4 = 45 degs
    noise_coord += color_id*100.0;

    float valeur = texture(image, uv_coord).r;

		float trame = 1.5;
		trame += simplex(noise_coord);
		trame *= 0.5;
		trame -= 0.25;

		// LINES
		trame = smoothstep(0.0 , 0.5, trame) * (1.0 - smoothstep(0.5, 1.0, trame));
		
        // ADJUST CONTRASTS
        if (trame > 0.5) {
            trame = gain(trame, 0.5);
        }else {
            trame = gain(trame, 0.7);
        }
        
		
		gris = step(trame, valeur);
		//gris = trame;
		
	}


  fragColor = gris;
}