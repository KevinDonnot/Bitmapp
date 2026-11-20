#version 300 es
precision highp float;

uniform sampler2D image;
uniform float ruling, matrice;
uniform float angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k;
uniform int color_count, color_id;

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

# define magic_number 3.

float bayer(vec2 pixelpos) {
    ivec2 ppos = ivec2(pixelpos);
    int sum = 0;

    for (int i = 0; i< int(matrice); i++) {
         ivec2 t = ppos & 1;
         sum = sum * 4 | (t.x ^ t.y) * 2 | t.x;
         ppos /= 2;
    }    
    return float(sum) / float(1 << (2 * int(matrice)));
}



void main() {

    float gris = -1.0;
    vec2 uv_coord = process_uv(uv);

    float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
    screen_angle = -screen_angle;
    if (uv_coord.x > 0.0) {

        vec2 lod = format / inch_to_mm * ruling * magic_number;
        vec2 p = uv_coord * lod;
        p = p * rot(screen_angle);
        vec2 cellule = floor(p);

        vec2 p_sample = cellule + 0.5;
        vec2 uv_sample = rot(screen_angle) * p_sample / lod;

        float valeur_image = texture(image, uv_sample).r;
        float bayer_gray = bayer(cellule);

        gris = step(bayer_gray, valeur_image);

    }
    
    fragColor = gris;
}