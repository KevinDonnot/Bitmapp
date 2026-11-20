#version 300 es
precision mediump float;

in vec2 uv;
out vec4 fragColor;

uniform sampler2D image, feedback;
uniform float ruling;
uniform float tick, continuity;
uniform float color_id;
uniform int color_count;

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



// by polyrhythm
// https://www.shadertoy.com/view/MssyDf
// #define F 0.0545
// #define K 0.062
// #define Da 1.0
// #define Db 0.5


// mrharicot
// https://www.shadertoy.com/view/XdfGDH
vec3 blur(sampler2D map) {

    vec3 final_colour = vec3(0.0);
    float kernel[1];
    kernel[0] = 0.5;

    // LIRE LES PIXELS AVANT ET APRÈS
    for (int i=-1; i<= 1; i++) {
        for (int j=-1; j<=1; j++) {
            vec2 uv_cible = uv + vec2(float(i),float(j)) / format;
            final_colour += kernel[1+j] * kernel[1+i] * texture(map, uv_cible).rgb;
        }
    }

    float Z = 0.0;
    for (int j=0; j<3; j++) {
        Z += kernel[j];
    }
    
    return final_colour/(Z*Z);

}


void getVal(vec2 uv, out vec2 val, out vec2 laplacian) {
    val = texture(feedback, uv).xy;
    laplacian = blur(feedback).xy - val;
}


void main() {
   
    float min_k = 0.;
    float max_k = 0.;
    float min_f = 0.;
    float max_f = 0.;

    if (continuity < 0.5) {
        min_k = map(continuity, 0., 0.5, 0.07, 0.06);
        max_k = map(continuity, 0., 0.5, 0.07, 0.08);
        min_f = map(continuity, 0., 0.5, 0.05, 0.07);
        max_f = map(continuity, 0., 0.5, 0.05, 0.07);
    }
    if (continuity >= 0.5) {
        min_k = map(continuity, 0.5, 1., 0.06, 0.06);
        max_k = map(continuity, 0.5, 1., 0.08, 0.06);
        min_f = map(continuity, 0.5, 1., 0.07, 0.07);
        max_f = map(continuity, 0.5, 1., 0.07, 0.07);
    }

    

    float gray = texture(image, uv).r;
    if (color_count == 4) {
        //gray = 1.0 - gray;
    }

    vec3 color = vec3(0.0);
    if (tick < 1.) {
        float a = 1.;
        float rng = hash22(floor(gl_FragCoord.xy)+color_id*0.1).r;
        float b = step(.9, rng);
        color = vec3(a,b,0);
    } else {
     	vec2 val, laplacian;
        getVal(uv, val, laplacian);        
        vec2 delta;
        float F = mix(min_f, max_f, 1.-gray);
        float K = mix(min_k, max_k, gray);
        float Da = 1.;// - 0.5 * gray;
        float Db = 0.2;// - 0.1 * gray;
 		delta.x = Da * laplacian.x - val.x * val.y * val.y + F * (1.0 - val.x);
  		delta.y = Db * laplacian.y + val.x * val.y * val.y - (K + F) * val.y;
        
        color = vec3(clamp(val + delta , 0., 1.), 0.0);
    }
    
    fragColor = vec4(vec3(color), 1.0);
}