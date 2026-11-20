#version 300 es
precision mediump float;

uniform sampler2D image;
uniform sampler2D macpaint;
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
uniform float magic;
///////////////////////
/* {{ HELPER FUNCTIONS }} */

uniform int motifs[36];

//int motifs[3]  = int[3](0,8,30);

# define magic_number 3.0

void main() {


    float motifs_actifs = 0.;
    for (int i=0; i<motifs.length(); i+=1) {
        if (motifs[i] == -1) {
            motifs_actifs = float(i);
            break;
        }
    }

    float steps = motifs_actifs;
    float gris = -1.0;
    vec2 uv_coord = process_uv(uv);

    float screen_angle = get_angle(color_count, color_id, angle, angle_r, angle_g, angle_b, angle_c, angle_m, angle_y, angle_k);
    screen_angle = -screen_angle;

    if (uv_coord.x > 0.0) {

        ////////////////////////////////////////////
        ////////////////////////////////////////////
        ////////////////////////////////////////////
        ////////////////////////////////////////////
        /// TRAME
        

        vec2 lod = format/inch_to_mm*ruling*magic_number;
        vec2 p_rot = rot(-screen_angle) * (uv_coord * lod); // repère de la grille tournée
        vec2 cell  = floor(p_rot);               // cellule (carré tourné) courante

        vec2 uv_pixel = (rot(screen_angle) * (cell + 0.5)) / lod;
	    gris = texture(image, uv_pixel).r;

        float steps_bw = steps+2.;
        gris = floor(gris*steps_bw)/steps_bw;

         // INIT IMAGE INTERPRETATION
        float w_motif = 8.;
        float grille_motif = 6.;
        float total_motifs = 36.;



        float trame = 1.0;

        if (gris < 1. / steps_bw-0.01) {
            // PURE BLACK
            trame = 0.0;
        } else if (gris >= 1. - (1. / steps_bw)) {

            // PURE WHITE
            trame = 1.0;
        } else {

            gris -= 1. / steps_bw;

            // DÉTERMINER LE MOTIF À UTILISER
            int n_motif = int(floor(gris*steps_bw));
            float motif = float(motifs[n_motif]);

            // LE TROUVER DANS L'ATLAS
            float motif_x = mod(motif, grille_motif);
            float motif_y = floor(motif / grille_motif);

            // PIXEL ENTIER DANS LE MOTIF (0..7), à partir de la même cellule
            // que celle utilisée pour échantillonner l'image
            vec2 px = mod(cell, w_motif);

            // POSITION DANS L'ATLAS (en pixels entiers)
            float x = px.x + motif_x * w_motif;
            float y = px.y + (grille_motif - motif_y - 1.) * w_motif; // atlas inversé en Y

            trame = texelFetch(macpaint, ivec2(int(x), int(y)), 0).r;

            
        }

        gris = trame;

        
        
       
        
        
        }
    
    fragColor = gris;
}